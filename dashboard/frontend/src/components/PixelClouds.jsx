'use client';

import React from 'react';

// ── 8-bit Pixel Art Cloud Sprite Definitions ──────────────────────────────
// ' ' = transparent
// 'B' = subtle slate outline
// 'W' = paper white fill
// 'S' = cloud mist shadow base

const CLOUD_SPRITE_1 = [
  '            BBBBBBBB            ',
  '          BBWWWWWWWWBB          ',
  '    BBBBBBWWWWWWWWWWWWBBBB      ',
  '  BBWWWWWWWWWWWWWWWWWWWWWWBB    ',
  'BBWWWWWWWWWWWWWWWWWWWWWWWWWWBB  ',
  'BBWWWWWWWWWWWWWWWWWWWWWWWWWWWWBB',
  'BBWWWWWWWWWWWWWWWWWWWWWWWWWWWWBB',
  'BBWWWWWWWWWWWWWWWWWWWWWWSSSSSSBB',
  'BBSSSSSSSSSSSSSSSSSSSSSSSSSSSSBB',
  '  BBSSSSSSSSSSSSSSSSSSSSSSSSBB  ',
  '    BBBBBBBBBBBBBBBBBBBBBBBB    ',
];

const CLOUD_SPRITE_2 = [
  '                BBBBBBBB                        ',
  '              BBWWWWWWWWBB                      ',
  '       BBBBBBBBWWWWWWWWWWWWBBBBBB               ',
  '     BBWWWWWWWWWWWWWWWWWWWWWWWWWWBBBB           ',
  '   BBWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBBBB       ',
  ' BBWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBB     ',
  'BBWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBB    ',
  'BBWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWBB    ',
  'BBWWWWWWWWWWWWWWWWWWWWWWWWWWWWSSSSSSSSSSSSBB    ',
  'BBSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSBB    ',
  '  BBSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSBB      ',
  '    BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB        ',
];

const CLOUD_SPRITE_3 = [
  '        BBBBBB        ',
  '      BBWWWWWWBB      ',
  '  BBBBWWWWWWWWWWBBBB  ',
  'BBWWWWWWWWWWWWWWWWWWBB',
  'BBWWWWWWWWWWWWWWWWWWBB',
  'BBWWWWWWWWWWWWSSSSSSBB',
  'BBSSSSSSSSSSSSSSSSSSBB',
  '  BBSSSSSSSSSSSSSSBB  ',
  '    BBBBBBBBBBBBBB    ',
];

function PixelCloudSvg({ matrix, pixelSize = 4 }) {
  const height = matrix.length;
  const width = Math.max(...matrix.map((row) => row.length));

  const rects = [];
  matrix.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const char = row[x];
      if (char === ' ') continue;

      let fill = '#ffffff';
      if (char === 'B') fill = 'rgba(100, 125, 150, 0.45)'; // soft pixel outline
      else if (char === 'W') fill = '#ffffff'; // pure white body
      else if (char === 'S') fill = '#cde4f7'; // soft sky shadow

      rects.push(
        <rect
          key={`${x}-${y}`}
          x={x * pixelSize}
          y={y * pixelSize}
          width={pixelSize}
          height={pixelSize}
          fill={fill}
        />
      );
    }
  });

  return (
    <svg
      width={width * pixelSize}
      height={height * pixelSize}
      viewBox={`0 0 ${width * pixelSize} ${height * pixelSize}`}
      style={{ shapeRendering: 'crispEdges' }}
      className="drop-shadow-[0_2px_8px_rgba(15,34,52,0.04)]"
    >
      {rects}
    </svg>
  );
}

// Configuration of floating clouds across the sky
const CLOUD_CONFIGS = [
  { id: 1, sprite: CLOUD_SPRITE_1, pixelSize: 4.5, top: '4%', duration: 75, delay: -6, bobDuration: 5.5, opacity: 0.85 },
  { id: 2, sprite: CLOUD_SPRITE_2, pixelSize: 4.0, top: '15%', duration: 95, delay: -68, bobDuration: 7.0, opacity: 0.70 },
  { id: 3, sprite: CLOUD_SPRITE_3, pixelSize: 3.5, top: '28%', duration: 55, delay: -20, bobDuration: 4.8, opacity: 0.80 },
  { id: 4, sprite: CLOUD_SPRITE_1, pixelSize: 5.0, top: '46%', duration: 85, delay: -45, bobDuration: 6.2, opacity: 0.65 },
  { id: 5, sprite: CLOUD_SPRITE_2, pixelSize: 3.8, top: '62%', duration: 70, delay: -10, bobDuration: 5.2, opacity: 0.75 },
  { id: 6, sprite: CLOUD_SPRITE_3, pixelSize: 4.2, top: '74%', duration: 65, delay: -52, bobDuration: 5.0, opacity: 0.78 },
  { id: 7, sprite: CLOUD_SPRITE_1, pixelSize: 4.6, top: '86%', duration: 110, delay: -96, bobDuration: 7.5, opacity: 0.60 },
];

export default function PixelClouds() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {CLOUD_CONFIGS.map((cloud) => (
        <div
          key={cloud.id}
          className="absolute"
          style={{
            top: cloud.top,
            animation: `pixelCloudDrift ${cloud.duration}s linear infinite`,
            animationDelay: `${cloud.delay}s`,
            opacity: cloud.opacity,
          }}
        >
          <div
            style={{
              animation: `pixelCloudBob ${cloud.bobDuration}s ease-in-out infinite`,
            }}
          >
            <PixelCloudSvg matrix={cloud.sprite} pixelSize={cloud.pixelSize} />
          </div>
        </div>
      ))}
    </div>
  );
}
