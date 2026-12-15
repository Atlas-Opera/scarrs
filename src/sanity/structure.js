import { ToastStock } from "./components/ToastStock";

const singleton = (S, type, title) =>
  S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type).title(title));

// Studio sidebar.
export const structure = (S) =>
  S.list()
    .title("Content")
    .items([
      singleton(S, "siteSettings", "Site settings"),
      singleton(S, "homePage", "Home page"),
      S.documentTypeListItem("page").title("Pages"),
      singleton(S, "menuPage", "Menus"),
      S.documentTypeListItem("pressItem").title("Press"),
      S.divider(),
      S.documentTypeListItem("product").title("Merch"),
      S.documentTypeListItem("productCategory").title("Merch categories"),
      S.documentTypeListItem("order").title("Orders"),
      S.documentTypeListItem("stockMovement").title("Inventory log"),
      S.listItem().title("Toast stock").id("toastStock").child(S.component(ToastStock).id("toastStock").title("Toast stock")),
      S.divider(),
      S.documentTypeListItem("contactForm").title("Contact forms"),
      S.listItem()
        .title("Form submissions")
        .schemaType("formSubmission")
        .child(
          S.list()
            .title("Form submissions")
            .items([
              S.listItem()
                .title("Inbox")
                .child(
                  S.documentList()
                    .title("Inbox")
                    .schemaType("formSubmission")
                    .filter('_type == "formSubmission" && spam != true')
                    .defaultOrdering([{ field: "submittedAt", direction: "desc" }]),
                ),
              S.listItem()
                .title("Spam")
                .child(
                  S.documentList()
                    .title("Spam")
                    .schemaType("formSubmission")
                    .filter('_type == "formSubmission" && spam == true')
                    .defaultOrdering([{ field: "submittedAt", direction: "desc" }]),
                ),
            ]),
        ),
    ]);
