import { preconnect } from "react-dom";
import { isExternalUrl } from "@/lib/links";
import { LocationSwitcher } from "./LocationSwitcher";
import { MenuPanel } from "./MenuPanel";
import { NavLinks } from "./NavLinks";
import { RichText } from "./RichText";
import { ScrollBar } from "./ScrollBar";
import styles from "./SiteHeader.module.scss";
import { SiteLogo } from "./SiteLogo";
import { SocialIcon } from "./SocialIcon";
import { platformTitle } from "@/lib/socialPlatforms";

// On every page: Order Online button + MENU toggle (Figma frames 19–24).
// The panel holds the menu, logo (mobile), locations, phone and email.
export function SiteHeader({ settings }) {
  const { menu, orderButton, addresses, socialLinks, storePhone, storeEmail, siteTitle } = settings || {};
  const socials = (socialLinks || []).filter((s) => s.platform && s.url);
  const orderUrl = orderButton?.url;

  // Most visitors come to tap Order Online: open the connection to the ordering
  // site early so it loads faster when they do.
  if (isExternalUrl(orderUrl)) preconnect(new URL(orderUrl).origin);

  return (
    <header className={styles.header}>
      <ScrollBar />
      {orderUrl && orderButton?.label && (
        <a href={orderUrl} target="_blank" rel="noopener" className={`btn-navy ${styles.order}`}>
          {orderButton.label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
      <MenuPanel>
        <div className={styles.panelInner}>
          <NavLinks links={menu} label="Main" className={styles.nav} />
          <SiteLogo settings={settings} className="w-44 md:hidden" />
          {/* Pinned to the bottom of the panel. */}
          <div className={styles.panelBottom}>
            {addresses?.length > 0 && (
              <LocationSwitcher>
                {addresses.map((a) => (
                  <address key={a._key} className="not-italic">
                    <RichText value={a.body} className="flex flex-col gap-4" />
                  </address>
                ))}
              </LocationSwitcher>
            )}
            {(socials.length > 0 || storePhone || storeEmail) && (
              <div className={styles.contact}>
                {/* Social icons, right above the phone number. */}
                {socials.length > 0 && (
                  <ul className={styles.socials}>
                    {socials.map((s) => (
                      <li key={s._key}>
                        <a
                          href={s.url}
                          {...(s.url.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                          aria-label={`${siteTitle || "Scarr's Pizza"} on ${platformTitle(s.platform)}`}
                          title={platformTitle(s.platform)}
                        >
                          <SocialIcon platform={s.platform} />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {storePhone && <a href={`tel:${storePhone.replace(/[^\d+]/g, "")}`}>{storePhone}</a>}
                {storeEmail && <a href={`mailto:${storeEmail}`}>{storeEmail}</a>}
              </div>
            )}
          </div>
        </div>
      </MenuPanel>
    </header>
  );
}
