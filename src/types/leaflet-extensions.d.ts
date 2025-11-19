// Tipagem para o plugin leaflet.locatecontrol
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as L from 'leaflet';

declare module 'leaflet' {
  namespace control {
    function locate(options?: any): any;
  }
}
