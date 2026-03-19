import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  ImageResizeMode,
  ImageSourcePropType,
  ImageStyle,
  StyleProp,
} from 'react-native';
import { getBundledFallbackImage, getPrimarySuitImageSource } from '../utils/suitImages';

type SuitImageLike = {
  name?: string;
  category?: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom' | string;
  images?: string[];
  availableColors?: string[];
};

interface SuitImageProps {
  suit: SuitImageLike;
  style: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
}

const isRemoteImage = (source: ImageSourcePropType): source is { uri: string } =>
  typeof source === 'object' && source != null && 'uri' in source && typeof source.uri === 'string';

export default function SuitImage({
  suit,
  style,
  resizeMode = 'contain',
}: SuitImageProps) {
  const primarySource = useMemo(() => getPrimarySuitImageSource(suit), [suit]);
  const fallbackSource = useMemo(() => getBundledFallbackImage(suit), [suit]);
  const [resolvedSource, setResolvedSource] = useState<ImageSourcePropType>(primarySource);

  useEffect(() => {
    setResolvedSource(primarySource);
  }, [primarySource]);

  const handleError = () => {
    if (resolvedSource !== fallbackSource && isRemoteImage(resolvedSource)) {
      setResolvedSource(fallbackSource);
    }
  };

  return (
    <Image
      source={resolvedSource}
      style={style}
      resizeMode={resizeMode}
      onError={handleError}
    />
  );
}
