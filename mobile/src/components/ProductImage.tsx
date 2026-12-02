import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { PRODUCT_ASSETS } from '../data/productAssets';
import type { Product } from '../types';

interface ProductImageProps {
  product: Pick<Product, 'id' | 'imageUrl'>;
  style?: StyleProp<ImageStyle>;
  resizeMode?: 'cover' | 'contain';
}

export function ProductImage({
  product,
  style,
  resizeMode = 'cover',
}: ProductImageProps) {
  const localSource = PRODUCT_ASSETS[product.id];
  const isRemote =
    product.imageUrl?.startsWith('http://') ||
    product.imageUrl?.startsWith('https://');

  const source = isRemote
    ? { uri: product.imageUrl }
    : localSource || PRODUCT_ASSETS['ro-01'];

  return <Image source={source} style={style} resizeMode={resizeMode} />;
}
