import { test, expect } from "vitest";
import { suggestions } from "../src/features/home/suggestions";
import { collect } from "../src/features/notifications/alerts";

const now = Date.parse("2026-12-19T08:00:00Z");
const plan = { now, today:"2026-12-19", plots:[{id:"one", remind:true, next_due:"2026-12-19"}] };
const time = now/1000;
const weather = {
  location:"Kolkata",
  outlook:{ time, zone:"Asia/Kolkata", hours:[{time:time+900,temp:42,mm:15}] },
  forecast:{time,hours:[900,4500,8100].map(offset=>({time:time+offset,chance:80}))},
};
const manual = [{id:"1",kind:"loan",day:plan.today},{id:"2",kind:"harvest",day:"2026-12-20"},
  {id:"3",kind:"scheme",day:"2026-12-21"}];
function get(data, muted=[]) {
  return suggestions(plan,data,{items:collect(plan,data,[],manual),muted});
}
test("fresh risks precede reminders, tomorrow is included and rain is not duplicated",()=>{
  const cards=get(weather);
  expect(cards.map(c=>c.href)).toEqual(["#farm-weather","#farm-weather","#notifications","#daily-plan","#notifications"]);
  expect(cards[3].rain).toBe(true);
  expect(get(weather,["rain@"+plan.today,"plot-one@"+plan.today])).toHaveLength(3);
});
test("old, missing and fallback weather do not drive suggestions",()=>{
  const partial = {...weather,forecast:{time,hours:weather.forecast.hours.slice(0,1)}};
  expect(get(partial).some(card=>card.rain)).toBe(false);
  for(const source of [null,{...weather,fallback:true},{...weather,location:"Unknown"},
    {...weather,forecast:{...weather.forecast,time:time-3600},outlook:{...weather.outlook,time:time-3600}}]){
    expect(get(source)).toHaveLength(3);
    expect(get(source).some(c=>c.rain || c.time)).toBe(false);
  }
});
