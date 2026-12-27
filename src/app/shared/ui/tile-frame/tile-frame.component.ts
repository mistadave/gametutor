import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The frame of a tile: a coloured band above the body. As a link it lifts on hover and focus.
 * The band takes its colour from `--tile-color`; who sets it also colours the band content.
 */
@Component({
  selector: 'a[appTileFrame], div[appTileFrame]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="band"><ng-content select="[tileBand]" /></div>
    <div class="body"><ng-content /></div>
  `,
  styleUrl: './tile-frame.component.scss',
})
export class TileFrameComponent {}
