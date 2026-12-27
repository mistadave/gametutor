import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { GUIDELINES_VERSION } from '@core/guidelines';

/** The rules that members accept when they join. A change of the text needs a new version. */
@Component({
  selector: 'app-guidelines-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { class: 'prose' },
  templateUrl: './guidelines-page.component.html',
})
export class GuidelinesPageComponent {
  protected readonly version = GUIDELINES_VERSION;
}
