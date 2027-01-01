import { describe, expect, it } from "vitest";
import { classifyWebPush, type WebPushEnvironment } from "./webPushAvailability";

const desktop: WebPushEnvironment = {
  userAgent: "Chrome", platform: "Win32", maxTouchPoints: 0,
  standalone: false, secure: true, serviceWorker: true, pushManager: true, notification: true,
};

describe("web push availability", () => {
  it("allows a supported secure desktop browser", () => {
    expect(classifyWebPush(desktop)).toBe("available");
  });
  it("requires a home-screen web app on iPhone even if APIs exist", () => {
    expect(classifyWebPush({...desktop, userAgent: "iPhone", platform: "iPhone"})).toBe("install_ios");
  });
  it("recognizes iPadOS with a desktop user agent", () => {
    expect(classifyWebPush({...desktop, platform: "MacIntel", maxTouchPoints: 5})).toBe("install_ios");
  });
  it("allows an installed iOS app only when its required APIs exist", () => {
    const ios = {...desktop, userAgent: "iPhone", standalone: true};
    expect(classifyWebPush(ios)).toBe("available");
    expect(classifyWebPush({...ios, pushManager: false})).toBe("unsupported");
  });
  it("rejects insecure and unsupported contexts", () => {
    expect(classifyWebPush({...desktop, secure: false})).toBe("insecure");
    expect(classifyWebPush({...desktop, notification: false})).toBe("unsupported");
  });
});
