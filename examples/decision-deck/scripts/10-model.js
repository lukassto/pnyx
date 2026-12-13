/* The model of this deck: inputs, formulas, options and chart settings.
   Formulas use numbers, references, + - * / ( ), min, max, ceil, floor, round and abs. */
window.DD_MODEL = {
 "storageKey": "deck.build-vs-buy",
 "illustrative": "illustrative",
 "format": {
  "currency": "$",
  "locale": "en-US",
  "monthShort": "mo",
  "monthPrefix": "M",
  "lessThanMonth": "< 1 mo",
  "never": "never",
  "none": "none"
 },
 "ui": {},
 "model": {
  "horizon": "years",
  "horizonLabel": "{n}-year",
  "perUnit": {
   "count": "users"
  },
  "compare": {
   "from": "A",
   "to": "B"
  },
  "lever": "minBuild",
  "onceLabel": "Up-front effort",
  "inputs": [
   {
    "id": "users",
    "label": "Team size, users",
    "value": 200,
    "slider": true,
    "min": 20,
    "max": 1000,
    "step": 10,
    "fmt": "int"
   },
   {
    "id": "years",
    "label": "Horizon, years",
    "value": 3,
    "slider": true,
    "min": 1,
    "max": 5,
    "step": 1,
    "fmt": "int"
   },
   {
    "id": "licence",
    "label": "Licence per user per month",
    "value": 120,
    "slider": true,
    "min": 40,
    "max": 240,
    "step": 5,
    "fmt": "money0"
   },
   {
    "id": "buildFte",
    "label": "Build team, engineers",
    "value": 4,
    "slider": true,
    "min": 1,
    "max": 10,
    "step": 0.5,
    "fmt": "plain"
   },
   {
    "id": "buildMonths",
    "label": "Build time, months",
    "value": 9,
    "slider": true,
    "min": 3,
    "max": 24,
    "step": 1,
    "fmt": "plain",
    "suffix": " mo"
   },
   {
    "id": "runFte",
    "label": "Run team after launch, engineers",
    "value": 2,
    "slider": true,
    "min": 0.5,
    "max": 6,
    "step": 0.5,
    "fmt": "plain"
   },
   {
    "id": "ticketsBuy",
    "label": "Support tickets per user per year (buy)",
    "value": 4,
    "slider": true,
    "min": 0,
    "max": 12,
    "step": 0.5,
    "fmt": "plain"
   },
   {
    "id": "minBuild",
    "label": "Minutes saved per user per day (build)",
    "value": 5,
    "slider": true,
    "min": -5,
    "max": 15,
    "step": 0.5,
    "fmt": "plain",
    "suffix": " min"
   },
   {
    "id": "fteCost",
    "short": "Engineer $/yr",
    "label": "Loaded cost of one engineer-year",
    "value": 140000,
    "min": 0
   },
   {
    "id": "hosting",
    "short": "Hosting $/yr",
    "label": "Hosting for the built tool",
    "value": 36000,
    "min": 0
   },
   {
    "id": "adminFte",
    "short": "Admin FTE (buy)",
    "label": "Admin effort for the bought tool",
    "value": 0.5,
    "min": 0
   },
   {
    "id": "integration",
    "short": "Integration $ once",
    "label": "Integration and migration for a bought tool",
    "value": 140000,
    "min": 0
   },
   {
    "id": "ticketsBuild",
    "short": "Tickets (build)",
    "label": "Tickets per user per year, built tool",
    "value": 3,
    "min": 0
   },
   {
    "id": "ticketCost",
    "short": "Cost per ticket $",
    "label": "Cost of one ticket",
    "value": 80,
    "min": 0
   },
   {
    "id": "rate",
    "short": "Loaded rate $/h",
    "label": "Loaded hourly rate",
    "value": 80,
    "min": 0
   },
   {
    "id": "days",
    "short": "Workdays / yr",
    "label": "Workdays per year",
    "value": 220,
    "min": 1
   },
   {
    "id": "churn",
    "short": "New users, % / yr",
    "label": "New users per year",
    "value": 25,
    "min": 0,
    "max": 100
   },
   {
    "id": "trainBuy",
    "short": "Training days (buy)",
    "label": "Training days per new user, bought tool",
    "value": 1,
    "min": 0
   },
   {
    "id": "trainBuild",
    "short": "Training days (build)",
    "label": "Training days per new user, built tool",
    "value": 0.5,
    "min": 0
   },
   {
    "id": "minBuy",
    "short": "Min saved (buy)",
    "label": "Minutes saved per user per day, bought tool",
    "value": 3
   },
   {
    "id": "minMix",
    "short": "Min saved (mix)",
    "label": "Minutes saved per user per day, mixed option",
    "value": 4.2
   },
   {
    "id": "coreShare",
    "short": "Seats still bought, %",
    "label": "Share of seats still bought in the mixed option",
    "value": 50,
    "min": 0,
    "max": 100
   },
   {
    "id": "extFte",
    "short": "Extension FTE",
    "label": "Team that extends the bought tool",
    "value": 0.75,
    "min": 0
   },
   {
    "id": "extBuild",
    "short": "Extensions $ once",
    "label": "One-off extension work",
    "value": 150000,
    "min": 0
   },
   {
    "id": "pocUsers",
    "short": "Proof users",
    "label": "Users in the proof of concept",
    "value": 25,
    "min": 1
   },
   {
    "id": "pocWeeks",
    "short": "Proof weeks",
    "label": "Length of the proof of concept in weeks",
    "value": 8,
    "min": 1
   }
  ],
  "derived": [
   {
    "id": "day",
    "expr": "rate * 8"
   },
   {
    "id": "hires",
    "expr": "users * churn / 100"
   },
   {
    "id": "buildYrs",
    "expr": "buildMonths / 12"
   }
  ],
  "categories": [
   {
    "id": "people",
    "label": "People",
    "color": "#46e3ff"
   },
   {
    "id": "licences",
    "label": "Licences",
    "color": "#b8ff3c"
   },
   {
    "id": "hosting",
    "label": "Hosting",
    "color": "#7fae2a"
   },
   {
    "id": "support",
    "label": "Support tickets",
    "color": "#ffb23f"
   },
   {
    "id": "training",
    "label": "Training",
    "color": "#a586ff"
   },
   {
    "id": "time",
    "label": "Time saved",
    "color": "#b8ff3c",
    "credit": true
   }
  ],
  "options": [
   {
    "id": "A",
    "name": "Buy a product",
    "short": "Buy",
    "color": "#ff4d7d",
    "desc": "Subscribe to an existing product. Live after integration, priced per user per month.",
    "drivers": "price per seat · seats · admin effort · integration",
    "art": {
     "caption": "FASTEST START, LICENCE FEES FOREVER"
    },
    "costs": {
     "people": "adminFte * fteCost",
     "licences": "users * licence * 12",
     "support": "users * ticketsBuy * ticketCost",
     "training": "hires * trainBuy * day",
     "time": "-users * days * minBuy / 60 * rate"
    },
    "once": "integration"
   },
   {
    "id": "B",
    "name": "Build in-house",
    "short": "Build",
    "color": "#b8ff3c",
    "desc": "A dedicated team builds the tool to fit our workflow exactly, then runs and extends it.",
    "drivers": "team size · build time · run team · hosting",
    "art": {
     "caption": "EXACT FIT, UP-FRONT INVESTMENT"
    },
    "costs": {
     "people": "runFte * fteCost",
     "hosting": "hosting",
     "support": "users * ticketsBuild * ticketCost",
     "training": "hires * trainBuild * day",
     "time": "-users * days * minBuild / 60 * rate"
    },
    "once": "buildFte * fteCost * buildMonths / 12"
   },
   {
    "id": "C",
    "name": "Buy and extend",
    "short": "Mix",
    "color": "#46e3ff",
    "desc": "Buy for the common cases, build only the few extensions that make the difference.",
    "drivers": "seats still bought · extension team · both cost bases",
    "art": {
     "caption": "BUY THE COMMODITY, BUILD THE EDGE"
    },
    "costs": {
     "people": "A.people + extFte * fteCost",
     "licences": "A.licences * coreShare / 100",
     "hosting": "hosting / 2",
     "support": "users * (ticketsBuy + ticketsBuild) / 2 * ticketCost",
     "training": "A.training",
     "time": "-users * days * minMix / 60 * rate"
    },
    "once": "A.once + extBuild"
   }
  ],
  "outputs": [
   {
    "id": "buyRun",
    "expr": "A.people + A.licences + A.support + A.training"
   },
   {
    "id": "licShare",
    "expr": "A.licences / buyRun"
   },
   {
    "id": "buyLicences",
    "expr": "A.licences"
   },
   {
    "id": "slipCost",
    "expr": "buildFte * fteCost * 0.5 + users * days / 2 * minBuild / 60 * rate"
   },
   {
    "id": "pocCost",
    "expr": "pocUsers * licence * pocWeeks / 4.33 + (adminFte + extFte) * fteCost * pocWeeks / 52 + integration / 2"
   }
  ]
 },
 "charts": {
  "bars": {
   "caption": "US$ PER USER PER MONTH · ILLUSTRATIVE LIST",
   "highlight": 3,
   "fmt": "money0",
   "items": [
    {
     "label": "Starter",
     "value": 45
    },
    {
     "label": "Team",
     "value": 80
    },
    {
     "label": "Growth",
     "value": 95
    },
    {
     "label": "Business",
     "value": 120
    },
    {
     "label": "Enterprise",
     "value": 190
    },
    {
     "label": "Self-hosted open source (infrastructure only)",
     "value": 25,
     "color": "3"
    }
   ]
  },
  "span": {
   "axisMax": 3,
   "axisWord": "year",
   "startLabel": "start",
   "title": "Build window: {{in.buildMonths}} months with {{in.buildFte}} engineers",
   "bars": [
    {
     "years": "d.buildYrs",
     "color": "2",
     "text": "{{in.buildMonths}} months until the first user"
    },
    {
     "years": 0.17,
     "color": "1",
     "text": "Buy: live after about 2 months of integration"
    }
   ],
   "marker": {
    "at": "in.years",
    "label": "planning horizon"
   }
  },
  "breakdown": {
   "option": "A",
   "highlight": "licences",
   "centerLabel": "IS LICENCE FEES",
   "parts": [
    {
     "cat": "licences",
     "label": "Licence fees",
     "detail": "{{in.users|int}} users × {{in.licence|money0}} × 12 months"
    },
    {
     "cat": "people",
     "label": "Admin effort",
     "detail": "{{in.adminFte}} FTE × {{in.fteCost|money0}}"
    },
    {
     "cat": "support",
     "label": "Support tickets",
     "detail": "{{in.ticketsBuy}} per user per year × {{in.ticketCost|money0}}"
    },
    {
     "cat": "training",
     "label": "Training",
     "detail": "{{d.hires|int}} new users × {{in.trainBuy}} day"
    }
   ]
  },
  "tornado": {
   "params": [
    {
     "input": "minBuild",
     "label": "Minutes saved / user / day (build)",
     "short": "Minutes saved per user per day",
     "lo": -2,
     "hi": 10,
     "fmt": "plain",
     "suffix": " min"
    },
    {
     "input": "licence",
     "label": "Licence per user per month",
     "lo": 60,
     "hi": 200,
     "fmt": "money0"
    },
    {
     "input": "buildFte",
     "label": "Build team, engineers",
     "lo": 2,
     "hi": 8,
     "fmt": "plain"
    },
    {
     "input": "buildMonths",
     "label": "Build time, months",
     "lo": 6,
     "hi": 18,
     "fmt": "plain",
     "suffix": " mo"
    },
    {
     "input": "runFte",
     "label": "Run team, engineers",
     "lo": 1,
     "hi": 4,
     "fmt": "plain"
    },
    {
     "input": "fteCost",
     "label": "Cost of one engineer-year",
     "lo": 100000,
     "hi": 190000,
     "fmt": "money"
    },
    {
     "input": "ticketsBuy",
     "label": "Tickets / user / year (buy)",
     "lo": 2,
     "hi": 8,
     "fmt": "plain"
    },
    {
     "input": "integration",
     "label": "Integration for a bought tool",
     "lo": 60000,
     "hi": 300000,
     "fmt": "money"
    },
    {
     "input": "hosting",
     "label": "Hosting for the built tool",
     "lo": 10000,
     "hi": 90000,
     "fmt": "money"
    },
    {
     "input": "minBuy",
     "label": "Minutes saved (buy)",
     "lo": 0,
     "hi": 6,
     "fmt": "plain",
     "suffix": " min"
    }
   ],
   "zeroLabel": "$0 · break-even",
   "todayLabel": "today"
  },
  "thresholds": {
   "items": [
    {
     "input": "minBuild",
     "question": "Minutes each user must save per day with the built tool",
     "range": [
      -5,
      15
     ],
     "fmt": "dec1",
     "suffix": " min"
    },
    {
     "input": "licence",
     "question": "Licence per user per month",
     "range": [
      40,
      240
     ],
     "fmt": "money0"
    },
    {
     "input": "buildMonths",
     "question": "Months the build takes",
     "range": [
      3,
      24
     ],
     "fmt": "dec1"
    },
    {
     "input": "buildFte",
     "question": "Engineers on the build team",
     "range": [
      1,
      10
     ],
     "fmt": "dec1"
    },
    {
     "input": "runFte",
     "question": "Engineers who run the tool after launch",
     "range": [
      0,
      6
     ],
     "fmt": "dec1"
    },
    {
     "input": "users",
     "question": "Number of users",
     "range": [
      20,
      1000
     ],
     "fmt": "int"
    }
   ]
  },
  "multiples": {
   "rows": {
    "input": "licence",
    "values": [
     60,
     120,
     180
    ],
    "fmt": "money0",
    "label": "per user / month"
   },
   "cols": {
    "input": "users",
    "values": [
     50,
     100,
     200,
     400
    ],
    "fmt": "int",
    "label": "{v} users"
   }
  },
  "matrix": {
   "recommend": "C",
   "criterionLabel": "Criterion",
   "weightLabel": "Weight",
   "scoreLabel": "Weighted score",
   "criteria": [
    {
     "label": "Cost over the horizon",
     "weight": 25,
     "scores": [
      2,
      4,
      3
     ]
    },
    {
     "label": "Time to first value",
     "weight": 20,
     "scores": [
      5,
      2,
      4
     ]
    },
    {
     "label": "Fit to our workflow",
     "weight": 20,
     "scores": [
      2,
      5,
      4
     ]
    },
    {
     "label": "Delivery and key-person risk",
     "weight": 15,
     "scores": [
      5,
      2,
      4
     ]
    },
    {
     "label": "Control of roadmap and data",
     "weight": 10,
     "scores": [
      2,
      5,
      4
     ]
    },
    {
     "label": "Exit options",
     "weight": 10,
     "scores": [
      4,
      3,
      4
     ]
    }
   ]
  }
 }
};
