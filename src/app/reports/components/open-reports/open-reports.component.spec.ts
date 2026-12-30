import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';

import { SessionService } from '@core/session.service';
import { SupabaseService } from '@core/supabase.service';
import { OpenReportsComponent } from './open-reports.component';

interface Row {
  report_id: string;
  link_id: string;
  link_title: string;
  game_name: string;
  reason: 'broken';
  note: string | null;
  created_at: string;
}

function row(n: number, link = n): Row {
  return {
    report_id: `report-${n}`, link_id: `link-${link}`, link_title: `Title ${link}`, game_name: 'Fixture game',
    reason: 'broken', note: null, created_at: '2026-12-30T10:00:00+00:00',
  };
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

let clients = 0;

describe('Open reports', () => {
  /** What the database holds. */
  let rows: Row[];
  /** The range of every read, in order. */
  let ranges: [offset: number, limit: number][];
  /** Every decision sent, in order. */
  let decisions: unknown[];
  /** Answers the next decision instead of the database. */
  let answer: Response | undefined;
  let failReads: boolean;
  let totals: (number | null)[];
  let decided: string[];
  let fixture: ComponentFixture<OpenReportsComponent>;
  let page: HTMLElement;

  /** A real supabase-js client whose requests end here. It answers as PostgREST with `max_rows` 1000. */
  async function postgrest(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = new URL(String(input instanceof Request ? input.url : input));
    if (url.pathname.endsWith('/admin_open_link_reports')) {
      const offset = Number(url.searchParams.get('offset'));
      const limit = Number(url.searchParams.get('limit'));
      ranges.push([offset, limit]);
      if (failReads) return json({ code: 'XX000', message: 'broken' }, 500);
      const part = rows.slice(offset, offset + Math.min(limit, 1000));
      return json(part, 200, { 'Content-Range': `${offset}-${offset + part.length - 1}/${rows.length}` });
    }
    const body = JSON.parse(String(init?.body));
    decisions.push(body);
    if (answer) {
      const next = answer;
      answer = undefined;
      return next;
    }
    const chosen = rows.find((entry) => entry.report_id === body.p_report_id)!;
    const removed = body.p_action === 'remove';
    rows = rows.filter((entry) => (removed ? entry.link_id !== chosen.link_id : entry !== chosen));
    return json(removed ? 'removed' : 'dismissed');
  }

  async function open(start: Row[]): Promise<void> {
    rows = start;
    const client = createClient('https://backend.test', 'test-key', {
      auth: { persistSession: false, autoRefreshToken: false, storageKey: `reports-spec-${++clients}` },
      global: { fetch: postgrest },
    });
    await TestBed.configureTestingModule({
      providers: [
        { provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } },
        { provide: SessionService, useValue: { state: signal({ status: 'admin' }), refresh: () => Promise.resolve() } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(OpenReportsComponent);
    fixture.componentInstance.totalChange.subscribe((total) => totals.push(total));
    fixture.componentInstance.decided.subscribe((outcome) => decided.push(outcome));
    page = fixture.nativeElement;
    // The dialog and the focus need a page on screen.
    document.body.appendChild(page);
    await render();
  }

  /** Waits for the requests and for the close event of the dialog, which the browser sends with a frame. */
  async function render(): Promise<void> {
    for (let i = 0; i < 4; i++) {
      fixture.detectChanges();
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
      await fixture.whenStable();
    }
  }

  const items = () => page.querySelectorAll('li');
  const dialog = () => page.querySelector('dialog')!;
  const button = (text: string, within: Element = dialog()) =>
    [...within.querySelectorAll('button')].find((entry) => entry.textContent!.trim() === text)!;

  async function press(target: HTMLElement): Promise<void> {
    target.focus();
    target.click();
    await render();
  }

  async function type(value: string): Promise<void> {
    const input = dialog().querySelector('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await render();
  }

  beforeEach(() => {
    ranges = [];
    decisions = [];
    totals = [];
    decided = [];
    answer = undefined;
    failReads = false;
  });

  afterEach(() => page.remove());

  it('reaches report 1,001 page by page, with the total of all from the start', async () => {
    await open(Array.from({ length: 1001 }, (_, i) => row(i + 1)));
    expect(items().length).toBe(100);
    expect(totals.at(-1)).toBe(1001);

    for (let pages = 1; page.querySelector('[data-more]') && pages <= 20; pages++) {
      page.querySelector<HTMLButtonElement>('[data-more]')!.click();
      await render();
    }
    expect(items().length).toBe(1001);
    expect(items()[1000].textContent).toContain('Title 1001');
    expect(totals.at(-1)).toBe(1001);
    expect(ranges).toEqual(Array.from({ length: 11 }, (_, i) => [i * 100, 100]));
    expect(page.querySelector('[data-more]')).toBeNull();
    expect(document.activeElement).toBe(items()[1000].querySelector('button'));
  });

  it('dismisses after a confirmation, and keeps row and focus on "Keep report open"', async () => {
    await open([row(1), row(2), row(3)]);
    const first = button('Dismiss report', items()[1]);

    await press(first);
    expect(dialog().textContent).toContain('The report will close. The link will stay available.');
    await press(button('Keep report open'));
    expect(decisions).toEqual([]);
    expect(items().length).toBe(3);
    expect(document.activeElement).toBe(first);

    await press(first);
    await press(button('Dismiss report'));
    expect(decisions).toEqual([{ p_report_id: 'report-2', p_action: 'dismiss' }]);
    expect(dialog().open).toBeFalse();
    expect(decided).toEqual(['dismissed']);
    expect(totals.at(-1)).toBe(2);
    expect(items().length).toBe(2);
    expect(document.activeElement).toBe(button('Remove link', items()[1]));
  });

  it('removes with a required reason, keeps it after a failure, and settles all rows of the link', async () => {
    await open([row(1, 7), row(2, 7)]);
    await press(button('Remove link', items()[0]));
    await press(button('Remove link'));
    expect(decisions).toEqual([]);
    expect(dialog().textContent).toContain('Enter a reason. The author will see it.');
    expect(document.activeElement).toBe(dialog().querySelector('input'));

    await type(' Off topic ');
    answer = json({ code: 'XX000', message: 'broken' }, 500);
    await press(button('Remove link'));
    expect(dialog().open).toBeTrue();
    expect(dialog().textContent).toContain("This change couldn't be saved. Try again.");
    expect(dialog().querySelector('input')!.value).toBe(' Off topic ');
    expect(items().length).toBe(2);

    await press(button('Remove link'));
    expect(decisions.at(-1)).toEqual({ p_report_id: 'report-1', p_action: 'remove', p_reason: 'Off topic' });
    expect(decided).toEqual(['removed']);
    expect(totals.at(-1)).toBe(0);
    expect(page.textContent).toContain('There are no open reports.');
    expect(document.activeElement).toBe(page.querySelector('h2'));
  });

  it('reads the queue again when another decision came first', async () => {
    await open([row(1), row(2)]);
    await press(button('Dismiss report', items()[0]));
    rows = [row(2)];
    answer = json('already_handled');
    await press(button('Dismiss report'));
    expect(page.textContent).toContain('This item has already been handled. The queue has been updated.');
    expect(decided).toEqual([]);
    expect(totals.at(-1)).toBe(1);
    expect(items().length).toBe(1);
    expect(document.activeElement).toBe(button('Remove link', items()[0]));
  });

  it('reports no total when the read fails, and reads again on request', async () => {
    failReads = true;
    await open([row(1)]);
    expect(page.textContent).toContain("Reports couldn't be loaded.");
    expect(totals).toEqual([]);

    failReads = false;
    await press(button('Reload reports', page));
    expect(items().length).toBe(1);
    expect(totals.at(-1)).toBe(1);
  });
});
