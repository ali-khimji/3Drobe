import { ImageSourcePropType } from 'react-native';

type SuitImageLike = {
  name?: string;
  category?: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom' | string;
  images?: string[];
  availableColors?: string[];
};

const LOCAL_SUIT_IMAGES_BY_NAME: Array<[string, ImageSourcePropType]> = [
  ['business', require('../../assets/business_suit.jpg')],
  ['charcoal', require('../../assets/charcoal_three_piece.jpg')],
  ['black tux', require('../../assets/black_tuxedo.png')],
  ['white tux', require('../../assets/white_tuxedo.png')],
  ['navy blazer', require('../../assets/navy_blazer.png')],
  ['beige blazer', require('../../assets/beige_blazer.png')],
  ['brown', require('../../assets/brown_two_piece.png')],
  ['grey', require('../../assets/grey_two_piece.png')],
  ['gray', require('../../assets/grey_two_piece.png')],
  ['tweed', require('../../assets/tweed_custom.png')],
];

const LOCAL_SUIT_IMAGES_BY_COLOR: Record<string, ImageSourcePropType> = {
  navy: require('../../assets/navy_two_piece.jpg'),
  blue: require('../../assets/navy_two_piece.jpg'),
  charcoal: require('../../assets/charcoal_three_piece.jpg'),
  grey: require('../../assets/grey_two_piece.png'),
  gray: require('../../assets/grey_two_piece.png'),
  black: require('../../assets/black_tuxedo.png'),
  brown: require('../../assets/brown_two_piece.png'),
  beige: require('../../assets/beige_blazer.png'),
  white: require('../../assets/white_tuxedo.png'),
};

const LOCAL_SUIT_IMAGES_BY_CATEGORY: Record<string, ImageSourcePropType> = {
  'two-piece': require('../../assets/navy_two_piece.jpg'),
  'three-piece': require('../../assets/charcoal_three_piece.jpg'),
  tuxedo: require('../../assets/black_tuxedo.png'),
  blazer: require('../../assets/navy_blazer.png'),
  custom: require('../../assets/tweed_custom.png'),
};

const LOCAL_SUIT_IMAGES_BY_FILE: Record<string, ImageSourcePropType> = {
  'beige_blazer.png': require('../../assets/beige_blazer.png'),
  'black_tuxedo.png': require('../../assets/black_tuxedo.png'),
  'brown_two_piece.png': require('../../assets/brown_two_piece.png'),
  'business_suit.jpg': require('../../assets/business_suit.jpg'),
  'charcoal_three_piece.jpg': require('../../assets/charcoal_three_piece.jpg'),
  'grey_two_piece.png': require('../../assets/grey_two_piece.png'),
  'navy_blazer.png': require('../../assets/navy_blazer.png'),
  'navy_two_piece.jpg': require('../../assets/navy_two_piece.jpg'),
  'tweed_custom.png': require('../../assets/tweed_custom.png'),
  'white_tuxedo.png': require('../../assets/white_tuxedo.png'),
};

export const getBundledFallbackImage = (suit: SuitImageLike): ImageSourcePropType => {
  const normalizedName = suit.name?.toLowerCase() || '';
  for (const [keyword, source] of LOCAL_SUIT_IMAGES_BY_NAME) {
    if (normalizedName.includes(keyword)) {
      return source;
    }
  }

  const primaryColor = suit.availableColors?.[0]?.toLowerCase() || '';
  for (const [keyword, source] of Object.entries(LOCAL_SUIT_IMAGES_BY_COLOR)) {
    if (primaryColor.includes(keyword)) {
      return source;
    }
  }

  return (
    LOCAL_SUIT_IMAGES_BY_CATEGORY[suit.category || ''] ||
    LOCAL_SUIT_IMAGES_BY_CATEGORY.custom
  );
};

const resolveStoredImage = (image: unknown): ImageSourcePropType | null => {
  if (typeof image !== 'string') {
    return null;
  }

  const normalized = image.trim();
  if (!normalized) return null;

  if (/^https?:\/\//i.test(normalized)) {
    return { uri: normalized };
  }

  const fileName = normalized.split('/').pop()?.toLowerCase() || normalized.toLowerCase();
  if (LOCAL_SUIT_IMAGES_BY_FILE[fileName]) {
    return LOCAL_SUIT_IMAGES_BY_FILE[fileName];
  }

  const baseName = fileName.replace(/\.[a-z0-9]+$/i, '');
  for (const [keyword, source] of LOCAL_SUIT_IMAGES_BY_NAME) {
    if (baseName.includes(keyword.replace(/\s+/g, '_')) || baseName.includes(keyword.replace(/\s+/g, '-')) || baseName.includes(keyword.replace(/\s+/g, ''))) {
      return source;
    }
  }

  return null;
};

export const getSuitImageSources = (suit: SuitImageLike): ImageSourcePropType[] => {
  const resolvedImages =
    (suit.images || [])
      .map(resolveStoredImage)
      .filter((image): image is ImageSourcePropType => image != null);

  if (resolvedImages.length > 0) {
    return resolvedImages;
  }

  return [getBundledFallbackImage(suit)];
};

export const getPrimarySuitImageSource = (suit: SuitImageLike): ImageSourcePropType =>
  getSuitImageSources(suit)[0];
