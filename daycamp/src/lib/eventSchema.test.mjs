import { test } from "node:test";
import assert from "node:assert/strict";
import { eventSchema, organizerWebsite, eventLocation } from "./eventSchema.mjs";

const camp = {
  title: "Stage de cirque", starts_at: "2027-07-25T22:00:00Z",
  ends_at: "2027-07-30T15:00:00Z", venue_name: "Kids Up Genève",
  address: "Chemin de Riantbosson 11", zip: "1217", locality: "Meyrin", canton: "GE",
  organizer_name: "Kids Up Genève", registration_url: "https://example.org/register",
  price_chf: 300,
};
const props = {
  url: "https://daycamp.ch/fr/camp/stage-de-cirque",
  image: "https://daycamp.ch/camp-activities/activity-05.webp",
  description: "Stage de cirque à Meyrin",
};

test("known session has valid address, date, image and provider URL", () => {
  const json = JSON.parse(JSON.stringify(eventSchema(camp, props)));
  assert.equal(json["@type"], "Event");
  assert.equal(json.startDate, "2027-07-26");
  assert.equal(json.endDate, "2027-07-30");
  assert.equal(json.location.name, "Kids Up Genève");
  assert.deepEqual(json.location.address, {
    "@type": "PostalAddress", streetAddress: "Chemin de Riantbosson 11",
    postalCode: "1217", addressLocality: "Meyrin", addressRegion: "GE", addressCountry: "CH",
  });
  assert.equal(json.eventStatus, "https://schema.org/EventScheduled");
  assert.equal(json.organizer.url, "https://www.kidsup.ch/geneve/");
  assert.equal(json.image, props.image);
  assert.equal(json.offers.price, 300);
  assert.ok(!("availability" in json.offers));
  assert.ok(!("performer" in json));
});

test("unknown or city-only locations never produce invalid Event markup", () => {
  assert.equal(eventSchema({...camp,venue_name:null,address:null,locality:null}, props), undefined);
  assert.equal(eventSchema({...camp,venue_name:" ",address:"",locality:"Meyrin"}, props), undefined);
  assert.equal(eventSchema({...camp,venue_name:"Venue",address:null,locality:null}, props), undefined);
  assert.equal(eventSchema({...camp,venue_name:"Meyrin",address:null},props),undefined);
  assert.equal(eventSchema({...camp,venue_name:"à définir",address:null},props),undefined);
});
test("named venue and town work without inventing a street; street works without invented venue", () => {
  assert.equal(eventLocation({...camp,address:null}).address.streetAddress, undefined);
  assert.equal(eventLocation({...camp,venue_name:null}).name, undefined);
  assert.equal(eventLocation({...camp,canton:"LI"}).address.addressCountry, "LI");
});
test("all four local canonical URLs and unique session links are retained", () => {
  for (const prefix of ["","/fr","/en","/it"]) {
    const url = "https://daycamp.ch"+prefix+"/camp/stage-de-cirque/session";
    assert.equal(eventSchema(camp,{...props,url}).url,url);
    assert.equal(eventSchema(camp,{...props,url})["@id"],url+"#event");
  }
});
test("multiple separately bookable sessions never get a group Event", () => {
  assert.equal(eventSchema({...camp,dates:[camp,camp]},props),undefined);
});
test("only verified optional facts and usable offers are output", () => {
  assert.equal(eventSchema({...camp,price_chf:null}, props).offers,undefined);
  assert.equal(eventSchema({...camp,registration_url:"javascript:alert(1)"},props).offers,undefined);
  assert.equal(eventSchema({...camp,price_chf:0},props).offers.price,0);
  const schema = eventSchema(camp,{...props,availability:"SoldOut",performer:{type:"PerformingGroup",name:"Verified group"}});
  assert.equal(schema.offers.availability,"https://schema.org/SoldOut");
  assert.equal(schema.performer.name,"Verified group");
  assert.equal(eventSchema(camp,{...props,availability:"maybe"}).offers.availability,undefined);
  assert.equal(organizerWebsite({organizer_name:"Unknown",registration_url:"https://tickets.example/"}),undefined);
  assert.equal(organizerWebsite({organizer_name:"TechLabs"}),"https://www.techlabs.ch/");
});
test("invalid dates, unsafe URLs and reverse date ranges do not emit Event", () => {
  assert.equal(eventSchema({...camp,starts_at:"invalid"},props),undefined);
  assert.equal(eventSchema({...camp,ends_at:"2027-07-01"},props),undefined);
  assert.equal(eventSchema(camp,{...props,url:"https://u:p@example.org/"}),undefined);
});
