import { faker } from "@faker-js/faker";
import type { AppSubmission, AppStatus } from "@/lib/types";

const statuses: AppStatus[] = ["pending", "approved", "rejected", "flagged"];

function createSubmission(id: number): AppSubmission {
  return {
    id: String(id),
    name: faker.company.name(),
    description: faker.company.catchPhrase(),
    status: faker.helpers.arrayElement(statuses),
    submittedAt: faker.date.recent({ days: 45 }).toISOString(),
  };
}

let dataset: AppSubmission[] | null = null;

export function getDataset(): AppSubmission[] {
  if (!dataset) {
    dataset = Array.from({ length: 250 }, (_, i) => createSubmission(i + 1));
  }
  return dataset;
}

export function updateStatus(
  id: string,
  status: AppStatus
): AppSubmission | null {
  const data = getDataset();
  const idx = data.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  data[idx] = { ...data[idx], status };
  return data[idx];
}
