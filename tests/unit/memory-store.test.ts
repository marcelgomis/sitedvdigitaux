import { createMemoryStore } from "@/lib/commandes/memory-store";
import { testOrderStore } from "./commandes-contract";

testOrderStore("commandes en mémoire", createMemoryStore());
