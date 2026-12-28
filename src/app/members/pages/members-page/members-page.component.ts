import { ChangeDetectionStrategy, Component, DOCUMENT, inject, signal, viewChild } from '@angular/core';

import { InviteFormComponent } from '../../components/invite-form/invite-form.component';
import { LinkDialogComponent, ShownLink } from '../../components/link-dialog/link-dialog.component';
import { CreatedLink } from '../../data/members.api';
import { portalLink } from '../../model/portal-link';

@Component({
  selector: 'app-members-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InviteFormComponent, LinkDialogComponent],
  templateUrl: './members-page.component.html',
  styleUrl: './members-page.component.scss',
})
export class MembersPageComponent {
  private readonly address = inject(DOCUMENT).baseURI;
  private readonly inviteForm = viewChild.required(InviteFormComponent);

  /** The one place that holds a created link. Closing the dialog empties it. */
  protected readonly shown = signal<ShownLink | null>(null);

  protected invited({ email, link }: { email: string; link: CreatedLink }): void {
    this.shown.set({ name: email, url: portalLink(this.address, link), joined: link.joined, earlier: link.earlier });
  }

  protected linkClosed(): void {
    this.shown.set(null);
    this.inviteForm().focus();
  }
}
