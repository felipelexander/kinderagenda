import {rows,places} from "../lib/leisureData";
export function GET(){return Response.json({rows,places});}
