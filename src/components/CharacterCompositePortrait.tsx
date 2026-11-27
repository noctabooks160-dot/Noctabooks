import React from 'react';
import type { CharacterAttributes } from '../types';
import {
  getLocalPortraitFallback,
  getUnsplashPortraitUrl,
  handleImgFallback,
} from '../utils/fallbackImages';

interface CharacterCompositePortraitProps {
  attrs: CharacterAttributes;
  view: 'frontal' | 'perfil';
  framing?: 'medio_cuerpo' | 'cuerpo_entero';
  customQuery?: string;
  candidateIndex?: number;
  className?: string;
}

export function buildCompositePortraitDataUrl(
  attrs: CharacterAttributes,
  view: 'frontal' | 'perfil',
  _framing: 'medio_cuerpo' | 'cuerpo_entero' = 'medio_cuerpo',
  customQuery = '',
  candidateIndex = 0,
): string {
  return getUnsplashPortraitUrl(attrs, view, customQuery, candidateIndex);
}

export const CharacterCompositePortrait: React.FC<CharacterCompositePortraitProps> = ({
  attrs,
  view,
  customQuery = '',
  candidateIndex = 0,
  className = '',
}) => {
  const photoUrl = getUnsplashPortraitUrl(attrs, view, customQuery, candidateIndex);
  const localFallback = getLocalPortraitFallback(attrs.gender);

  return (
    <img
      src={photoUrl}
      alt={`Retrato artístico (${attrs.gender})`}
      referrerPolicy="no-referrer"
      onError={(e) => handleImgFallback(e, localFallback)}
      className={`w-full h-full object-cover object-top ${className}`}
    />
  );
};
