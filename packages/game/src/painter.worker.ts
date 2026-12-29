import { draw, print } from './draw.ts';
import type { Job, Done } from './studio.ts';
const me = self as unknown as { onmessage: ((e: MessageEvent<Job>) => void) | null; postMessage(m: Done, t: Transferable[]): void };
me.onmessage = ({ data: j }) => {
  if (j.kind === 'print') { const bmp = (print(j.name, j.w, j.h) as OffscreenCanvas); const copy = new OffscreenCanvas(bmp.width, bmp.height); copy.getContext('2d')!.drawImage(bmp, 0, 0); const b = copy.transferToImageBitmap(); me.postMessage({ id: j.id, bmp: b, w: b.width, h: b.height, ox: 0, oy: 0 }, [b]); return; }
  const d = draw(j.name, j.k), bmp = (d.c as OffscreenCanvas).transferToImageBitmap(); me.postMessage({ id: j.id, bmp, w: d.w, h: d.h, ox: d.ox, oy: d.oy }, [bmp]);
};
