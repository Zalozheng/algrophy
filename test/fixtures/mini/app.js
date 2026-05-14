// Uses util by filename reference
import { format } from './util.js';

export class Widget {
  constructor() { this.name = 'w'; }
  render() { return format('widget'); }
}

export function makeWidget() {
  return new Widget();
}
