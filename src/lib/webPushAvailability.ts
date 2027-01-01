export type WebPushAvailability = "available" | "install_ios" | "insecure" | "unsupported";

export type WebPushEnvironment = {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  standalone: boolean;
  secure: boolean;
  serviceWorker: boolean;
  pushManager: boolean;
  notification: boolean;
};

/** iPadOS desktop-mode Safari reports MacIntel. Feature checks still decide
 * support once the app is installed; never pretend a regular iOS tab can push. */
export function classifyWebPush(env: WebPushEnvironment): WebPushAvailability {
  const ios = /iPhone|iPad|iPod/i.test(env.userAgent) ||
    (env.platform === "MacIntel" && env.maxTouchPoints > 1);
  if (!env.secure) return "insecure";
  if (ios && !env.standalone) return "install_ios";
  return env.serviceWorker && env.pushManager && env.notification ? "available" : "unsupported";
}
