// Routes for the sparks in the hero. Each is one trace copied out of public/circuit.svg (same
// 1600 x 900 coordinates), picked because most of it shows in the columns either side of the
// name on a landscape screen, above the fold. `len` is the trace's length in those units.
export const PULSE_TRACES: { d: string; len: number }[] = [
  { d: 'M 360,140 L 360,300 L 380,320 L 500,320 L 580,400 L 580,576', len: 597 },
  { d: 'M 340,140 L 340,340 L 240,440 L 240,480 L 280,520 L 280,536', len: 454 },
  { d: 'M 380,100 L 516,100', len: 136 },
  { d: 'M 380,80 L 496,80', len: 116 },
  { d: 'M 1460,420 L 1340,420 L 1280,360 L 1280,160 L 1260,140 L 1260,60 L 1240,40 L 1240,-20', len: 601 },
  { d: 'M 1160,420 L 1160,260 L 1140,240 L 1004,240', len: 324 },
  { d: 'M 1180,420 L 1180,260 L 1197.2,242.8', len: 184 },
  { d: 'M 1220,220 L 1220,396', len: 176 },
  { d: 'M 1160,120 L 1020,120 L 980,80 L 840,80 L 780,20 L 780,-20', len: 461 },
  { d: 'M 1160,140 L 1000,140 L 942.8,197.2', len: 241 },
]
