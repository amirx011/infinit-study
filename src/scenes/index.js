/* Browser entry for the study demos. The build wraps this in an IIFE and inlines
 * it before the article app, so the page never asks the network for a script. */

import { IDS, buildScene } from './registry.js';
import { mount } from './runtime.js';

window.__INFINIT_SCENES__ = {
  ids: IDS.slice(),
  mount,
  geometry(id, params) {
    return buildScene(id, params || {}, 'live');
  },
};
