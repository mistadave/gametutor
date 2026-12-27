import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Game } from '../game';

@Component({
    selector: 'app-game',
    templateUrl: './game.component.html',
    styleUrls: ['./game.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class GameComponent implements OnInit {
  @Input() game?:Game;
  constructor() { }

  ngOnInit(): void {
  }

}
