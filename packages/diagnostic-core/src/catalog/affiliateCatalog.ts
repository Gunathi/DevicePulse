import type { AffiliateTriggerKey } from '../types/engine';

export interface AffiliateProduct {
  key: AffiliateTriggerKey;
  title: string;
  brand: string;
  category: string;
  problemSolved: string;
  priceEstimate: string;
  ctaLabel: string;
  url: string;
  alternateTitle?: string;
  alternateUrl?: string;
}

/**
 * Contextual hardware fix catalog mapped directly from deterministic verdicts.
 * Replace `devicepulse-20` with your live Amazon Associates tag before launch.
 */
export const AFFILIATE_CATALOG: Record<AffiliateTriggerKey, AffiliateProduct> = {
  USB_3_HUB: {
    key: 'USB_3_HUB',
    title: 'Anker 7-in-1 Powered USB 3.0 Data Hub',
    brand: 'Anker',
    category: 'USB Bandwidth Fix',
    problemSolved: 'Eliminates USB 2.0 bottlenecks capping 1080p/4K webcams to 720p/15fps.',
    priceEstimate: '$29',
    ctaLabel: 'Fix USB Bandwidth',
    url: 'https://www.amazon.com/s?k=Anker+Powered+USB+3.0+Data+Hub&tag=devicepulse-20',
  },
  KEY_LIGHT: {
    key: 'KEY_LIGHT',
    title: 'Logitech Litra Glow LED Streaming Light',
    brand: 'Logitech',
    category: 'Low-Light Fix',
    problemSolved: 'Raises facial luminance so webcam sensors stop dropping frame rates to compensate for darkness.',
    priceEstimate: '$59',
    ctaLabel: 'Fix Low Light',
    url: 'https://www.amazon.com/s?k=Logitech+Litra+Glow+Key+Light&tag=devicepulse-20',
    alternateTitle: 'Elgato Key Light Neo',
    alternateUrl: 'https://www.amazon.com/s?k=Elgato+Key+Light+Neo&tag=devicepulse-20',
  },
  WEBCAM_UPGRADE: {
    key: 'WEBCAM_UPGRADE',
    title: 'Logitech C920x HD Pro Webcam',
    brand: 'Logitech',
    category: 'Camera Upgrade',
    problemSolved: 'True 1080p 30fps glass optics with dual mics and automatic low-light correction.',
    priceEstimate: '$69',
    ctaLabel: 'Upgrade Webcam',
    url: 'https://www.amazon.com/s?k=Logitech+C920x+HD+Pro+Webcam&tag=devicepulse-20',
    alternateTitle: 'Logitech Brio 4K',
    alternateUrl: 'https://www.amazon.com/s?k=Logitech+Brio+4K+Webcam&tag=devicepulse-20',
  },
  MIC_UPGRADE: {
    key: 'MIC_UPGRADE',
    title: 'HyperX SoloCast USB Condenser Mic',
    brand: 'HyperX',
    category: 'Clear Voice Upgrade',
    problemSolved: 'Fixes quiet laptop mics and background hiss with cardioid voice isolation and tap-to-mute.',
    priceEstimate: '$49',
    ctaLabel: 'Fix Mic Clarity',
    url: 'https://www.amazon.com/s?k=HyperX+SoloCast+USB+Microphone&tag=devicepulse-20',
    alternateTitle: 'Rode NT-USB Mini / Shure MV7',
    alternateUrl: 'https://www.amazon.com/s?k=Rode+NT-USB+Mini&tag=devicepulse-20',
  },
  HEADPHONE_UPGRADE: {
    key: 'HEADPHONE_UPGRADE',
    title: 'Sennheiser HD 560S Reference Headphones',
    brand: 'Sennheiser',
    category: 'Stereo Audio Fix',
    problemSolved: 'Replaces worn cables or imbalanced drivers with matched left/right stereo transducers.',
    priceEstimate: '$149',
    ctaLabel: 'View Audio Fix',
    url: 'https://www.amazon.com/s?k=Sennheiser+HD+560S&tag=devicepulse-20',
    alternateTitle: 'Sony WH-1000XM5',
    alternateUrl: 'https://www.amazon.com/s?k=Sony+WH-1000XM5&tag=devicepulse-20',
  },
  HALL_EFFECT_CONTROLLER: {
    key: 'HALL_EFFECT_CONTROLLER',
    title: '8BitDo Ultimate Hall Effect Controller',
    brand: '8BitDo',
    category: 'Zero-Drift Upgrade',
    problemSolved: 'Magnetic Hall Effect thumbsticks physically eliminate potentiometer stick drift.',
    priceEstimate: '$49',
    ctaLabel: 'Upgrade to Hall Effect',
    url: 'https://www.amazon.com/s?k=8BitDo+Ultimate+Hall+Effect+Controller&tag=devicepulse-20',
    alternateTitle: 'GameSir G7 SE Hall Effect',
    alternateUrl: 'https://www.amazon.com/s?k=GameSir+G7+SE+Controller&tag=devicepulse-20',
  },
};

export function getAffiliateProduct(key?: AffiliateTriggerKey): AffiliateProduct | null {
  if (!key) return null;
  return AFFILIATE_CATALOG[key] ?? null;
}

