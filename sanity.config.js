"use client";

import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";
import { formPresets } from "./src/sanity/formPresets";
import { schemaTypes, singletonTypes } from "./src/sanity/schemaTypes";
import { structure } from "./src/sanity/structure";

// Records the site writes itself: editors can read and remove, not create or edit.
const siteWrittenTypes = ["order", "stockMovement", "formSubmission"];

export default defineConfig({
  basePath: "/studio",
  title: "Scarr's Pizza",
  projectId: projectId || "missing",
  dataset,
  schema: {
    types: schemaTypes,
    templates: (templates) => [
      ...templates.filter(
        ({ schemaType, id }) =>
          !singletonTypes.includes(schemaType) && !siteWrittenTypes.includes(schemaType) && id !== "contactForm",
      ),
      // Contact forms start from a preset field list (Catering, Private events, General, Job).
      ...Object.entries(formPresets).map(([formType, preset]) => ({
        id: `contactForm-${formType}`,
        title: `${preset.title} form`,
        schemaType: "contactForm",
        value: { title: preset.title, formType, fields: preset.fields },
      })),
    ],
  },
  document: {
    actions: (actions, { schemaType }) => {
      if (singletonTypes.includes(schemaType)) {
        return actions.filter(({ action }) => !["unpublish", "delete", "duplicate"].includes(action));
      }
      if (siteWrittenTypes.includes(schemaType)) {
        return actions.filter(({ action }) => action === "delete");
      }
      return actions;
    },
  },
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
});
