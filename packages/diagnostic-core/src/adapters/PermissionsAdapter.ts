import type { DiagnosticToolType, MediaDeviceOption } from '../types/engine';

export const EXTENSION_PERMISSION_REDIRECT = 'EXTENSION_PERMISSION_REDIRECT';

interface ChromeRuntimeLike {
  runtime?: {
    id?: string;
    getURL?: (path: string) => string;
  };
  tabs?: {
    create: (createProperties: { url: string }) => void;
  };
}

function getChromeApi(): ChromeRuntimeLike | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { chrome?: ChromeRuntimeLike }).chrome;
}

export function isExtensionContext(): boolean {
  const chromeApi = getChromeApi();
  return Boolean(chromeApi?.runtime?.id);
}

export function isExtensionPopupView(): boolean {
  if (!isExtensionContext() || typeof window === 'undefined') return false;
  return window.location.pathname.endsWith('popup.html');
}

export function openExtensionFullPage(tool: DiagnosticToolType = 'webcam', reason = 'permission_grant'): boolean {
  const chromeApi = getChromeApi();
  if (!chromeApi?.runtime?.getURL || !chromeApi?.tabs?.create) {
    return false;
  }
  const url = chromeApi.runtime.getURL(`tab.html?tool=${encodeURIComponent(tool)}&reason=${encodeURIComponent(reason)}`);
  chromeApi.tabs.create({ url });
  return true;
}

/**
 * Adapter Pattern: Standardizes media permission requests across web pages and
 * Manifest V3 extension popups (which close immediately when permission prompts appear).
 */
export class PermissionsAdapter {
  public static async requestMediaAccess(
    constraints: MediaStreamConstraints,
    tool: DiagnosticToolType = 'webcam'
  ): Promise<MediaStream> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('MEDIA_DEVICES_UNSUPPORTED');
    }

    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (error: unknown) {
      const errName = error instanceof Error ? error.name : '';
      if (
        isExtensionPopupView() &&
        (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'AbortError')
      ) {
        openExtensionFullPage(tool, 'permission_grant');
        throw new Error(EXTENSION_PERMISSION_REDIRECT);
      }
      throw error;
    }
  }

  public static async enumerateDevicesSafe(kind?: MediaDeviceKind): Promise<MediaDeviceOption[]> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => (!kind ? true : d.kind === kind))
        .map((d, idx) => ({
          deviceId: d.deviceId,
          kind: d.kind,
          label: d.label || `${d.kind === 'videoinput' ? 'Camera' : d.kind === 'audioinput' ? 'Microphone' : 'Output'} ${idx + 1}`,
        }));
    } catch {
      return [];
    }
  }
}

