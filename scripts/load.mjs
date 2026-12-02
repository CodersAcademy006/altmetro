// Load a city pack in Node (cities/<id>/). The files are data: they are parsed as JSON, never run.
import fs from 'node:fs';
import { cleanPack } from '../src/pack-check.js';
const root = new URL('..', import.meta.url);
export const cityUrl = (id, name) => new URL(`cities/${id}/${name}`, root);
export function readCity(id = 'bengaluru', { calibrated = true } = {}) {
  const json = name => JSON.parse(fs.readFileSync(cityUrl(id, name), 'utf8')), b = fs.readFileSync(cityUrl(id, 'skim.bin'));
  let CAL = null; if (calibrated) try { CAL = json('calibration.json'); } catch (e) { /* not fitted yet */ }
  let works = null; try { works = json('roadworks.json'); } catch (e) { /* no road works */ }
  let nature = null; try { nature = json('nature.json'); } catch (e) { /* no nature file */ }
  const opt = f => { try { return json(f); } catch (e) { return null; } };   // optional files
  return cleanPack({ id, city: json('city.json'), D: json('data.json'), skim: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), CAL, works, nature, hourly: opt('hourly.json'), stations: opt('stations.json') });
}
export const cityIds = () => fs.readdirSync(new URL('cities/', root)).filter(d => fs.existsSync(cityUrl(d, 'city.json')));
