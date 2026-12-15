import { contactForm } from "./documents/contactForm";
import { formSubmission } from "./documents/formSubmission";
import { homePage } from "./documents/homePage";
import { menuPage } from "./documents/menuPage";
import { order } from "./documents/order";
import { page } from "./documents/page";
import { pressItem } from "./documents/pressItem";
import { product } from "./documents/product";
import { productCategory } from "./documents/productCategory";
import { siteSettings } from "./documents/siteSettings";
import { stockMovement } from "./documents/stockMovement";
import { menuLink } from "./objects/links";
import { introText, richText, simpleText } from "./objects/text";

export const singletonTypes = ["siteSettings", "homePage", "menuPage"];

export const schemaTypes = [
  // objects
  menuLink,
  simpleText,
  introText,
  richText,
  // documents
  siteSettings,
  homePage,
  menuPage,
  page,
  pressItem,
  product,
  productCategory,
  order,
  stockMovement,
  contactForm,
  formSubmission,
];
