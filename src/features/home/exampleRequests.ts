/**
 * exampleRequests.ts — sample client requests for the "Try an example" feature.
 * Written to cover a range of completeness so the product demonstrates both
 * confirmed findings and missing decisions.
 */

export interface ExampleRequest {
  label: string;
  text: string;
}

export const EXAMPLE_REQUESTS: ExampleRequest[] = [
  {
    label: "Bakery website",
    text: `Hi, I need a 5-page website for my bakery. The site should have a contact form and an online booking system for cake orders. My budget is around £2,000 and I need it live by end of February. I will provide all the photos and product descriptions. We already use WordPress for our blog so we'd prefer to stick with that.`,
  },
  {
    label: "Freelance portfolio",
    text: `I'm a graphic designer looking to build a portfolio website to show my work and attract new clients. I want something modern and clean — maybe 6 or 7 pages. I need a gallery section, a contact form, and links to my social media. Not sure about the budget yet. Would like it done as soon as possible.`,
  },
];
