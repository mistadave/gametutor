import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-sign-in-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<h1>Sign in</h1><form><input type="email" /><input type="password" /><button type="button">Sign in</button></form>',
})
export class SignInPageComponent {}
