import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'a[appTileFrame], div[appTileFrame]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class TileFrameComponent {}
