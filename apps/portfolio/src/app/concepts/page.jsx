// apps/portfolio/src/app/concepts/page.jsx

import { ConceptPrototype } from "@/components/concepts/ConceptPrototype";
import { CONCEPT_IDS } from "@/components/concepts/concept-content";

export default async function ConceptsPage({ searchParams }) {
  const { c } = await searchParams;
  const initialConcept = CONCEPT_IDS.includes(c) ? c : CONCEPT_IDS[0];

  return <ConceptPrototype initialConcept={initialConcept} />;
}
