import { categories } from "@/lib/data/demo";
import { products } from "@/lib/data/demo-products";
import { createLocalCatalogue } from "@/lib/data/local-catalogue";
import { testCatalogue } from "./catalogue-contract";

testCatalogue("catalogue local", createLocalCatalogue(products, categories));
