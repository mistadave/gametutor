import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core';

import { ButtonComponent } from '@shared/ui/button/button.component';
import { NoticeComponent } from '@shared/ui/notice/notice.component';
import { TagComponent } from '@shared/ui/tag/tag.component';
import { Account, linkExpired, linkValidUntil } from '../../model/account';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "28 Dec 2026" in the browser's time zone. Not DatePipe, which adds 12 kB to the initial bundle. */
const day = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

export type RowAction = 'link' | 'remove' | 'suspend' | 'reinstate';

/** One person: an open invite until they have joined, then a member. */
@Component({
  selector: 'app-account-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, NoticeComponent, TagComponent],
  templateUrl: './account-row.component.html',
  styleUrl: './account-row.component.scss',
})
export class AccountRowComponent {
  readonly account = input.required<Account>();
  /** The row of the signed-in person, which offers nothing. */
  readonly own = input<boolean>(false);
  /** A link is being created for this person. */
  readonly working = input<boolean>(false);
  /** A link is being created or shown for somebody: none can be asked for now. */
  readonly busy = input<boolean>(false);
  /** Why the last action of this row failed. */
  readonly problem = input<string>('');
  readonly picked = output<RowAction>();

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected readonly joined = computed(() => this.account().joinedAt !== null);
  protected readonly name = computed(() => this.account().pseudonym ?? this.account().email);
  // Worked out when the list is drawn, not every second.
  protected readonly expired = computed(() => linkExpired(this.account(), new Date()));
  /** The one date of the row and what it says. */
  protected readonly when = computed(() => {
    const { joinedAt, suspendedAt } = this.account();
    if (suspendedAt) return { label: 'Suspended', date: suspendedAt, text: day(suspendedAt) };
    if (joinedAt) return { label: 'Joined', date: joinedAt, text: day(joinedAt) };
    const end = linkValidUntil(this.account());
    if (!end) return null;
    const label = this.expired() ? 'Link expired' : 'Link valid until';
    return { label, date: end, text: `${day(end)}, ${end.toTimeString().slice(0, 5)}` };
  });

  /** For when the pressed button is gone: the name stays in every state. */
  focusName(): void {
    this.title().nativeElement.focus();
  }
}
