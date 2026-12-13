/* The model of this deck: inputs, formulas, options and chart settings.
   Formulas use numbers, references, + - * / ( ), min, max, ceil, floor, round and abs. */
window.DD_MODEL = {
 "storageKey": "deck.template",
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
   "count": "units"
  },
  "compare": {
   "from": "A",
   "to": "B"
  },
  "lever": "benefitB",
  "onceLabel": "Up-front cost",
  "inputs": [
   {
    "id": "units",
    "label": "Number of units",
    "value": 100,
    "slider": true,
    "min": 10,
    "max": 500,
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
    "id": "feeA",
    "label": "Fee per unit per month, option A",
    "value": 60,
    "slider": true,
    "min": 10,
    "max": 200,
    "step": 5,
    "fmt": "money0"
   },
   {
    "id": "feeB",
    "label": "Fee per unit per month, option B",
    "value": 90,
    "slider": true,
    "min": 10,
    "max": 200,
    "step": 5,
    "fmt": "money0"
   },
   {
    "id": "setupB",
    "label": "One-time cost of option B",
    "value": 80000,
    "slider": true,
    "min": 0,
    "max": 400000,
    "step": 10000,
    "fmt": "money"
   },
   {
    "id": "staffB",
    "label": "Staff for option B, FTE",
    "value": 1,
    "slider": true,
    "min": 0,
    "max": 5,
    "step": 0.5,
    "fmt": "plain"
   },
   {
    "id": "ticketsA",
    "label": "Support tickets per unit per year, A",
    "value": 4,
    "slider": true,
    "min": 0,
    "max": 12,
    "step": 0.5,
    "fmt": "plain"
   },
   {
    "id": "benefitB",
    "label": "Minutes saved per unit per day, B",
    "value": 8,
    "slider": true,
    "min": -5,
    "max": 15,
    "step": 0.5,
    "fmt": "plain",
    "suffix": " min"
   },
   {
    "id": "staffA",
    "short": "Staff A, FTE",
    "label": "Staff for option A, FTE",
    "value": 0.5,
    "min": 0
   },
   {
    "id": "fteCost",
    "short": "FTE $/yr",
    "label": "Cost of one FTE-year",
    "value": 120000,
    "min": 0
   },
   {
    "id": "ticketsB",
    "short": "Tickets B",
    "label": "Tickets per unit per year, B",
    "value": 3,
    "min": 0
   },
   {
    "id": "ticketCost",
    "short": "Cost per ticket $",
    "label": "Cost of one ticket",
    "value": 60,
    "min": 0
   },
   {
    "id": "rate",
    "short": "Hourly rate $",
    "label": "Loaded hourly rate",
    "value": 70,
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
    "id": "benefitA",
    "short": "Min saved, A",
    "label": "Minutes saved per unit per day, A",
    "value": 2
   },
   {
    "id": "benefitC",
    "short": "Min saved, C",
    "label": "Minutes saved per unit per day, C",
    "value": 3.5
   },
   {
    "id": "mixShare",
    "short": "Share of A in C, %",
    "label": "Share of option A inside option C",
    "value": 50,
    "min": 0,
    "max": 100
   },
   {
    "id": "setupC",
    "short": "One-time C $",
    "label": "One-time cost of option C",
    "value": 60000,
    "min": 0
   },
   {
    "id": "trialUnits",
    "short": "Trial units",
    "label": "Units in the trial",
    "value": 20,
    "min": 1
   },
   {
    "id": "trialWeeks",
    "short": "Trial weeks",
    "label": "Length of the trial in weeks",
    "value": 8,
    "min": 1
   }
  ],
  "derived": [
   {
    "id": "setupYrs",
    "expr": "setupB / fteCost"
   }
  ],
  "categories": [
   {
    "id": "fees",
    "label": "Fees",
    "color": "#b8ff3c"
   },
   {
    "id": "staff",
    "label": "Staff",
    "color": "#46e3ff"
   },
   {
    "id": "support",
    "label": "Support",
    "color": "#ffb23f"
   },
   {
    "id": "benefit",
    "label": "Benefit",
    "color": "#b8ff3c",
    "credit": true
   }
  ],
  "options": [
   {
    "id": "A",
    "name": "Option A",
    "short": "Baseline",
    "color": "#ff4d7d",
    "desc": "Describe the baseline in one or two sentences: what it is and how it works today.",
    "drivers": "driver one · driver two · driver three",
    "art": {
     "caption": "CAPTION UNDER THE DRAWING"
    },
    "costs": {
     "fees": "units * feeA * 12",
     "staff": "staffA * fteCost",
     "support": "units * ticketsA * ticketCost",
     "benefit": "-units * days * benefitA / 60 * rate"
    }
   },
   {
    "id": "B",
    "name": "Option B",
    "short": "Change",
    "color": "#b8ff3c",
    "desc": "Describe the alternative in one or two sentences.",
    "drivers": "driver one · driver two · driver three",
    "art": {
     "caption": "CAPTION UNDER THE DRAWING"
    },
    "costs": {
     "fees": "units * feeB * 12",
     "staff": "staffB * fteCost",
     "support": "units * ticketsB * ticketCost",
     "benefit": "-units * days * benefitB / 60 * rate"
    },
    "once": "setupB"
   },
   {
    "id": "C",
    "name": "Option C",
    "short": "Mix",
    "color": "#46e3ff",
    "desc": "Describe the mix of the two, or a third approach.",
    "drivers": "driver one · driver two · driver three",
    "art": {
     "caption": "CAPTION UNDER THE DRAWING"
    },
    "costs": {
     "fees": "A.fees * mixShare / 100 + B.fees * (1 - mixShare / 100)",
     "staff": "(A.staff + B.staff) / 2",
     "support": "(A.support + B.support) / 2",
     "benefit": "-units * days * benefitC / 60 * rate"
    },
    "once": "setupC"
   }
  ],
  "outputs": [
   {
    "id": "runA",
    "expr": "A.fees + A.staff + A.support"
   },
   {
    "id": "feeShare",
    "expr": "A.fees / runA"
   },
   {
    "id": "feesA",
    "expr": "A.fees"
   },
   {
    "id": "slipCost",
    "expr": "setupB / 2 + units * days / 2 * benefitB / 60 * rate"
   },
   {
    "id": "trialCost",
    "expr": "trialUnits * feeB * trialWeeks / 4.33 + staffB * fteCost * trialWeeks / 52 + setupB / 4"
   }
  ]
 },
 "charts": {
  "bars": {
   "caption": "AXIS CAPTION",
   "highlight": 2,
   "fmt": "money0",
   "items": [
    {
     "label": "Small",
     "value": 20
    },
    {
     "label": "Medium",
     "value": 40
    },
    {
     "label": "Large",
     "value": 60
    },
    {
     "label": "Extra large",
     "value": 100
    },
    {
     "label": "Alternative (colour 3)",
     "value": 30,
     "color": "3"
    }
   ]
  },
  "span": {
   "axisMax": 3,
   "axisWord": "year",
   "startLabel": "start",
   "title": "Timeline title",
   "bars": [
    {
     "years": "in.years",
     "color": "2",
     "text": "Inside the bar: {{in.years}} years"
    },
    {
     "years": 0.5,
     "color": "1",
     "text": "Caption of the thin bar"
    }
   ],
   "marker": {
    "at": 1.5,
    "label": "marker label"
   }
  },
  "breakdown": {
   "option": "A",
   "highlight": "fees",
   "centerLabel": "IS FEES",
   "parts": [
    {
     "cat": "fees",
     "label": "Fees",
     "detail": "{{in.units|int}} units × {{in.feeA|money0}} × 12 months"
    },
    {
     "cat": "staff",
     "label": "Staff",
     "detail": "{{in.staffA}} FTE × {{in.fteCost|money0}}"
    },
    {
     "cat": "support",
     "label": "Support",
     "detail": "{{in.ticketsA}} tickets per unit × {{in.ticketCost|money0}}"
    }
   ]
  },
  "tornado": {
   "params": [
    {
     "input": "benefitB",
     "label": "Minutes saved per day (B)",
     "short": "Minutes saved per day",
     "lo": -2,
     "hi": 14,
     "fmt": "plain",
     "suffix": " min"
    },
    {
     "input": "feeB",
     "label": "Fee per unit, option B",
     "lo": 40,
     "hi": 160,
     "fmt": "money0"
    },
    {
     "input": "feeA",
     "label": "Fee per unit, option A",
     "lo": 30,
     "hi": 120,
     "fmt": "money0"
    },
    {
     "input": "staffB",
     "label": "Staff for B, FTE",
     "lo": 0,
     "hi": 3,
     "fmt": "plain"
    },
    {
     "input": "setupB",
     "label": "One-time cost of B",
     "lo": 20000,
     "hi": 250000,
     "fmt": "money"
    },
    {
     "input": "ticketsA",
     "label": "Tickets per unit (A)",
     "lo": 1,
     "hi": 8,
     "fmt": "plain"
    },
    {
     "input": "fteCost",
     "label": "Cost of one FTE-year",
     "lo": 80000,
     "hi": 180000,
     "fmt": "money"
    },
    {
     "input": "units",
     "label": "Number of units",
     "lo": 30,
     "hi": 300,
     "fmt": "int"
    }
   ],
   "zeroLabel": "0 · break-even",
   "todayLabel": "today"
  },
  "thresholds": {
   "items": [
    {
     "input": "benefitB",
     "question": "Minutes saved per unit per day",
     "range": [
      -5,
      15
     ],
     "fmt": "dec1",
     "suffix": " min"
    },
    {
     "input": "feeB",
     "question": "Fee per unit per month, option B",
     "range": [
      10,
      200
     ],
     "fmt": "money0"
    },
    {
     "input": "setupB",
     "question": "One-time cost of option B",
     "range": [
      0,
      400000
     ],
     "fmt": "money"
    },
    {
     "input": "staffB",
     "question": "Staff for option B, FTE",
     "range": [
      0,
      5
     ],
     "fmt": "dec1"
    },
    {
     "input": "feeA",
     "question": "Fee per unit per month, option A",
     "range": [
      10,
      200
     ],
     "fmt": "money0"
    },
    {
     "input": "units",
     "question": "Number of units",
     "range": [
      10,
      500
     ],
     "fmt": "int"
    }
   ]
  },
  "multiples": {
   "rows": {
    "input": "feeB",
    "values": [
     60,
     90,
     120
    ],
    "fmt": "money0",
    "label": "per unit / month"
   },
   "cols": {
    "input": "units",
    "values": [
     30,
     60,
     120,
     240
    ],
    "fmt": "int",
    "label": "{v} units"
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
      3,
      3,
      4
     ]
    },
    {
     "label": "Criterion two",
     "weight": 25,
     "scores": [
      2,
      5,
      4
     ]
    },
    {
     "label": "Criterion three",
     "weight": 20,
     "scores": [
      5,
      2,
      4
     ]
    },
    {
     "label": "Criterion four",
     "weight": 15,
     "scores": [
      4,
      3,
      4
     ]
    },
    {
     "label": "Criterion five",
     "weight": 15,
     "scores": [
      2,
      5,
      3
     ]
    }
   ]
  }
 }
};
