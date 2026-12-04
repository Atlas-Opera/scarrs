import { MenuTabs } from "@/components/MenuTabs";
import { PageShell } from "@/components/PageShell";
import { RichText } from "@/components/RichText";
import { buildMetadata } from "@/lib/seo";
import { getMenuPage, getSettings } from "@/sanity/fetch";

export async function generateMetadata() {
  const [menuPage, settings] = await Promise.all([getMenuPage(), getSettings()]);
  return buildMetadata({ title: "Menus", description: menuPage?.seoDescription, image: menuPage?.seoImage }, settings);
}

// Intro, then tabs that jump to each menu (/menus#drinks), then each menu:
// heading, intro, and sections of items (name + formatted details/prices).
export default async function MenusPage() {
  const [menuPage, settings] = await Promise.all([getMenuPage(), getSettings()]);
  const menus = menuPage?.menus || [];

  // Tabs highlight the menu you're scrolled to.
  const sidebar =
    menus.length > 1 ? (
      <MenuTabs menus={menus.map(({ _key, title, anchor }) => ({ _key, title, anchor }))} />
    ) : null;

  return (
    <PageShell settings={settings} sidebar={sidebar}>
      <article className="flex flex-col gap-14">
        <h1 className="sr-only">Menus</h1>
        <RichText value={menuPage?.intro} className="type-body flex max-w-[40rem] flex-col gap-3 uppercase" />

        {menus.map((menu) => (
          <section key={menu._key} id={menu.anchor} className="flex scroll-mt-24 flex-col gap-6">
            <h2 className="type-display">{menu.title}</h2>
            <RichText value={menu.intro} className="type-small flex max-w-[40rem] flex-col gap-2 uppercase" />
            {(menu.sections || []).map((section) => (
              <section key={section._key} className="flex flex-col gap-4">
                <h3 className="type-button bg-navy px-4 py-3 text-paper">{section.heading}</h3>
                <ul className="grid grid-cols-1 gap-x-8 gap-y-6 px-1 sm:grid-cols-2 lg:grid-cols-3">
                  {(section.items || []).map((item) => (
                    <li key={item._key}>
                      <h4 className="font-bold tracking-[0.04em] uppercase">{item.name}</h4>
                      <RichText value={item.details} className="type-small flex flex-col gap-1" />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <RichText value={menu.notes} className="type-small flex max-w-[40rem] flex-col gap-1 text-muted" />
          </section>
        ))}
      </article>
    </PageShell>
  );
}
