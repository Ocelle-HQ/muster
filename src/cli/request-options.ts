import { Command, InvalidArgumentError } from "commander";
import { RequestBudget } from "../core/behavioral/request-budget.js";

function parseLimit(value: string): number {
  const count = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(count)) {
    throw new InvalidArgumentError("must be a nonnegative safe integer");
  }
  return count;
}

export function registerRequestLimit(command: Command): Command {
  return command.option("--max-requests <n>", "limit live model requests for this invocation", parseLimit);
}

export function requestBudget(limit?: number): RequestBudget | undefined {
  return limit === undefined ? undefined : new RequestBudget(limit);
}
