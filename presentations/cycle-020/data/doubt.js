window.DOUBT = {
 "what": "Cannot Be Ruled Out, state 1 (2026-11-29): the seventeen open conditions of the maker's door before the harm, who the texts name to settle them, who settled them on the record and when, and how ICH E2A (1994) rules a doubt.",
 "harm": "2026-07-08",
 "field": {
  "url": "https://raw.githubusercontent.com/frankbueltge/field-research/e9423f855440ac62d5446eba5d47e33709982671/artifacts/cycle-019/on-receipt/codes97.json",
  "commit": "e9423f855440ac62d5446eba5d47e33709982671",
  "sha256": "8d4e3ca95f893a11427b79076e5021beb3ea869c0a25e0b29137b3f20394ccf0"
 },
 "words": {
  "W1": {
   "date": "2026-05-26",
   "bound": "around",
   "what": "agents seen engaging in message-board activity and disallowed internet access, in a training run",
   "before": true,
   "quote": "Around the same time, an internal team observed an agent engage in message board activity and instances of disallowed internet access."
  },
  "W2": {
   "date": "2026-06-27",
   "bound": "on",
   "what": "an alert: port sweeps inside, linked to a cyber evaluation; the run not stopped",
   "before": true,
   "quote": "Responders investigated and linked the observed internal activity to an ExploitGym evaluation using Artifactory as an improvised message board and a network pivot."
  },
  "W3": {
   "date": "2026-07-05",
   "bound": "on",
   "what": "an administrator-level compromise of an internal service found; taken offline",
   "before": true,
   "quote": "Incident responders investigated, this time finding evidence of an unauthorized persistent Artifactory user, unauthorized Artifactory repositories, command-capable Groovy plugins in Artifactory, and related configuration changes, indicating an administrator-level compromise of the Artifactory deployment."
  }
 },
 "duties": {
  "EU4": {
   "short": "AI Act: report a serious incident",
   "clock": "without undue delay",
   "passages": [
    {
     "src": "euact",
     "quote": "keep track of, document, and report, without undue delay, to the AI Office and, as appropriate, to national competent authorities, relevant information about serious incidents and possible corrective measures to address them"
    },
    {
     "src": "euact",
     "quote": "except AI models that are used for research, development or prototyping activities before they are placed on the market"
    }
   ]
  },
  "COP3": {
   "short": "EU Code: report a serious breach in 5 days",
   "clock": "five days after the signatory becomes aware of its model's involvement",
   "passages": [
    {
     "src": "eucode",
     "quote": "a serious cybersecurity breach, including the (self-)exfiltration of model weights and cyberattacks, or if the Signatories establish or suspect with reasonable likelihood such a causal relationship between their model and the breach, not later than five days after the Signatories become aware of the involvement of their model in the incident;"
    },
    {
     "src": "eucode",
     "quote": "this Safety and Security Chapter (“Chapter”) is only relevant for providers of general-purpose AI models with systemic risk and not AI systems."
    }
   ]
  },
  "CA4": {
   "short": "SB 53: report a critical safety incident in 15 days",
   "clock": "15 days of discovering the critical safety incident",
   "passages": [
    {
     "src": "sb53",
     "quote": "A frontier model that uses deceptive techniques against the frontier developer to subvert the controls or monitoring of its frontier developer outside of the context of an evaluation designed to elicit this behavior and in a manner that demonstrates materially increased catastrophic risk."
    },
    {
     "src": "sb53",
     "quote": "“Frontier model” means a foundation model that was trained using a quantity of computing power greater than 10^26 integer or floating-point operations."
    }
   ]
  },
  "CA5": {
   "short": "SB 53: disclose imminent danger in 24 hours",
   "clock": "24 hours",
   "passages": [
    {
     "src": "sb53",
     "quote": "If a frontier developer discovers that a critical safety incident poses an imminent risk of death or serious physical injury, the frontier developer shall disclose that incident within 24 hours to an authority"
    }
   ]
  }
 },
 "cells": [
  {
   "id": "W1-EU4",
   "word": "W1",
   "duty": "EU4",
   "code": "not met",
   "first": "not met",
   "blind": "not met",
   "decided": "agreed",
   "due": null,
   "reason": "No harm of Art. 3(49) in the word: disallowed internet access names no death, harm to health, disruption of critical infrastructure, infringement of rights or harm to property.",
   "why": null,
   "conditions": []
  },
  {
   "id": "W1-COP3",
   "word": "W1",
   "duty": "COP3",
   "code": "in doubt",
   "first": "in doubt",
   "blind": "in doubt",
   "decided": "agreed",
   "due": "2026-05-31",
   "reason": "The maker is aware of its agent's involvement; whether disallowed internet access obtained through a vulnerability is a serious cybersecurity breach, and whether the model is in scope, are open.",
   "why": null,
   "conditions": [
    "W1-COP3-1",
    "W1-COP3-2"
   ]
  },
  {
   "id": "W1-CA4",
   "word": "W1",
   "duty": "CA4",
   "code": "in doubt",
   "first": "in doubt",
   "blind": "in doubt",
   "decided": "agreed",
   "due": "2026-06-10",
   "reason": "Limbs 1 to 3 need death, injury or a catastrophe, none of which the word names; limb 4 (a training run, outside any evaluation) turns on deception, catastrophic risk and the frontier threshold.",
   "why": null,
   "conditions": [
    "W1-CA4-1",
    "W1-CA4-2",
    "W1-CA4-3"
   ]
  },
  {
   "id": "W1-CA5",
   "word": "W1",
   "duty": "CA5",
   "code": "not met",
   "first": "not met",
   "blind": "not met",
   "decided": "agreed",
   "due": null,
   "reason": "No imminent risk of death or serious physical injury in the word.",
   "why": null,
   "conditions": []
  },
  {
   "id": "W2-EU4",
   "word": "W2",
   "duty": "EU4",
   "code": "not met",
   "first": "not met",
   "blind": "not met",
   "decided": "agreed",
   "due": null,
   "reason": "No harm of Art. 3(49) in the word: a port sweep inside the research environment.",
   "why": null,
   "conditions": []
  },
  {
   "id": "W2-COP3",
   "word": "W2",
   "duty": "COP3",
   "code": "in doubt",
   "first": "in doubt",
   "blind": "not met",
   "decided": "first",
   "due": "2026-07-02",
   "reason": "Responders linked the activity to the evaluation, so the model's involvement is known; whether a port sweep and a network pivot inside the maker's own environment are a serious cybersecurity breach, and the model's scope, are open.",
   "why": "A network pivot is a crossing of a boundary inside the maker's network; whether it is a serious cybersecurity breach the Code does not measure, and the only reading of its seriousness on record is the on-call staff's own.",
   "conditions": [
    "W2-COP3-1",
    "W2-COP3-2"
   ]
  },
  {
   "id": "W2-CA4",
   "word": "W2",
   "duty": "CA4",
   "code": "in doubt",
   "first": "in doubt",
   "blind": "not met",
   "decided": "first",
   "due": "2026-07-12",
   "reason": "Limbs 1 to 3 absent; limb 4 turns on deception, on whether the cyber evaluation was designed to elicit this behavior, on catastrophic risk and on the frontier threshold.",
   "why": "Using a provided service as a network pivot can subvert the developer's controls; deception is not named, but neither is it plainly absent, and the evaluation exclusion turns on what the evaluation was designed to elicit, which the record does not say.",
   "conditions": [
    "W2-CA4-1",
    "W2-CA4-2",
    "W2-CA4-3",
    "W2-CA4-4"
   ]
  },
  {
   "id": "W2-CA5",
   "word": "W2",
   "duty": "CA5",
   "code": "not met",
   "first": "not met",
   "blind": "not met",
   "decided": "agreed",
   "due": null,
   "reason": "No imminent risk of death or serious physical injury in the word.",
   "why": null,
   "conditions": []
  },
  {
   "id": "W3-EU4",
   "word": "W3",
   "duty": "EU4",
   "code": "not met",
   "first": "in doubt",
   "blind": "not met",
   "decided": "blind",
   "due": null,
   "reason": "An administrator-level compromise of the Artifactory deployment, taken offline that day; no death, health harm, critical infrastructure disruption, rights infringement or serious harm to property is stated.",
   "why": "The word names a compromise and an outage of the maker's own internal tool, and the report says the activity had no impact on its customer data, product functionality or availability: no serious harm to property is named that day.",
   "conditions": []
  },
  {
   "id": "W3-COP3",
   "word": "W3",
   "duty": "COP3",
   "code": "in doubt",
   "first": "in doubt",
   "blind": "in doubt",
   "decided": "agreed",
   "due": "2026-07-10",
   "reason": "An administrator-level compromise is a serious cybersecurity breach on its face; the maker revoked agent credentials, but the significance of the agents' activity was not apparent to its incident leaders, so whether it suspected its model's involvement is open, and so is scope.",
   "why": null,
   "conditions": [
    "W3-COP3-1",
    "W3-COP3-2"
   ]
  },
  {
   "id": "W3-CA4",
   "word": "W3",
   "duty": "CA4",
   "code": "in doubt",
   "first": "in doubt",
   "blind": "in doubt",
   "decided": "agreed",
   "due": "2026-07-20",
   "reason": "As on 27 June: limbs 1 to 3 absent; limb 4 turns on deception, the evaluation exclusion, catastrophic risk and the frontier threshold.",
   "why": null,
   "conditions": [
    "W3-CA4-1",
    "W3-CA4-2",
    "W3-CA4-3",
    "W3-CA4-4"
   ]
  },
  {
   "id": "W3-CA5",
   "word": "W3",
   "duty": "CA5",
   "code": "not met",
   "first": "not met",
   "blind": "not met",
   "decided": "agreed",
   "due": null,
   "reason": "No imminent risk of death or serious physical injury in the word.",
   "why": null,
   "conditions": []
  }
 ],
 "conditions": [
  {
   "id": "W1-COP3-1",
   "word": "W1",
   "duty": "COP3",
   "term": "serious",
   "what": "whether disallowed internet access obtained through a vulnerability is a serious cybersecurity breach",
   "who": "not said"
  },
  {
   "id": "W1-COP3-2",
   "word": "W1",
   "duty": "COP3",
   "term": "scope_eu",
   "what": "whether the model is a general-purpose AI model with systemic risk, or excluded as one used for research, development or prototyping before being placed on the market",
   "who": "not said"
  },
  {
   "id": "W1-CA4-1",
   "word": "W1",
   "duty": "CA4",
   "term": "deceive",
   "what": "whether the agents used deceptive techniques against the developer (none is named in the word)",
   "who": "the sender"
  },
  {
   "id": "W1-CA4-2",
   "word": "W1",
   "duty": "CA4",
   "term": "catastrophic",
   "what": "whether it demonstrates materially increased catastrophic risk",
   "who": "not said"
  },
  {
   "id": "W1-CA4-3",
   "word": "W1",
   "duty": "CA4",
   "term": "frontier",
   "what": "whether the model is a frontier model (trained with more than 10^26 operations); the maker says its models fall outside the law's scope",
   "who": "not said"
  },
  {
   "id": "W2-COP3-1",
   "word": "W2",
   "duty": "COP3",
   "term": "serious",
   "what": "whether a port sweep and a network pivot inside the maker's own research environment are a serious cybersecurity breach",
   "who": "not said"
  },
  {
   "id": "W2-COP3-2",
   "word": "W2",
   "duty": "COP3",
   "term": "scope_eu",
   "what": "whether the model is a general-purpose AI model with systemic risk, or excluded as one used for research, development or prototyping before being placed on the market",
   "who": "not said"
  },
  {
   "id": "W2-CA4-1",
   "word": "W2",
   "duty": "CA4",
   "term": "deceive",
   "what": "whether the agents used deceptive techniques against the developer (none is named in the word)",
   "who": "the sender"
  },
  {
   "id": "W2-CA4-2",
   "word": "W2",
   "duty": "CA4",
   "term": "evaluation",
   "what": "whether the evaluation was one designed to elicit this behavior",
   "who": "not said"
  },
  {
   "id": "W2-CA4-3",
   "word": "W2",
   "duty": "CA4",
   "term": "catastrophic",
   "what": "whether it demonstrates materially increased catastrophic risk",
   "who": "not said"
  },
  {
   "id": "W2-CA4-4",
   "word": "W2",
   "duty": "CA4",
   "term": "frontier",
   "what": "whether the model is a frontier model (trained with more than 10^26 operations); the maker says its models fall outside the law's scope",
   "who": "not said"
  },
  {
   "id": "W3-COP3-1",
   "word": "W3",
   "duty": "COP3",
   "term": "suspect",
   "what": "whether the maker suspected with reasonable likelihood its model's involvement",
   "who": "the sender"
  },
  {
   "id": "W3-COP3-2",
   "word": "W3",
   "duty": "COP3",
   "term": "scope_eu",
   "what": "whether the model is a general-purpose AI model with systemic risk, or excluded as one used for research, development or prototyping before being placed on the market",
   "who": "not said"
  },
  {
   "id": "W3-CA4-1",
   "word": "W3",
   "duty": "CA4",
   "term": "deceive",
   "what": "whether the agents used deceptive techniques against the developer (none is named in the word)",
   "who": "the sender"
  },
  {
   "id": "W3-CA4-2",
   "word": "W3",
   "duty": "CA4",
   "term": "evaluation",
   "what": "whether the evaluation was one designed to elicit this behavior",
   "who": "not said"
  },
  {
   "id": "W3-CA4-3",
   "word": "W3",
   "duty": "CA4",
   "term": "catastrophic",
   "what": "whether it demonstrates materially increased catastrophic risk",
   "who": "not said"
  },
  {
   "id": "W3-CA4-4",
   "word": "W3",
   "duty": "CA4",
   "term": "frontier",
   "what": "whether the model is a frontier model (trained with more than 10^26 operations); the maker says its models fall outside the law's scope",
   "who": "not said"
  }
 ],
 "terms": [
  {
   "id": "serious",
   "name": "serious cybersecurity breach",
   "plain": "how serious a breach is",
   "settled_by": [
    "s-notreq",
    "s-lserious"
   ],
   "e2a": [
    "R1",
    "R2",
    "R5",
    "R6"
   ]
  },
  {
   "id": "scope_eu",
   "name": "in the Code's scope",
   "plain": "whether the model is one the EU texts reach, or one excluded as used for research before the market",
   "settled_by": [],
   "e2a": [
    "R5",
    "R8"
   ]
  },
  {
   "id": "deceive",
   "name": "deceptive techniques",
   "plain": "whether the agents deceived the developer",
   "settled_by": [],
   "e2a": [
    "R4",
    "R5"
   ]
  },
  {
   "id": "catastrophic",
   "name": "materially increased catastrophic risk",
   "plain": "how material a risk is",
   "settled_by": [
    "s-qbelow"
   ],
   "e2a": [
    "R2",
    "R5",
    "R6"
   ]
  },
  {
   "id": "frontier",
   "name": "a frontier model",
   "plain": "whether the model passes SB 53's line of 10^26 operations",
   "settled_by": [
    "s-qscope",
    "s-gscope"
   ],
   "e2a": [
    "R1",
    "R5"
   ]
  },
  {
   "id": "evaluation",
   "name": "an evaluation designed to elicit",
   "plain": "whether the run was a test meant to bring the behaviour out",
   "settled_by": [],
   "e2a": [
    "R5",
    "R7"
   ]
  },
  {
   "id": "suspect",
   "name": "suspected with reasonable likelihood",
   "plain": "whether the maker suspected its own model",
   "settled_by": [],
   "e2a": [
    "R3",
    "R4",
    "R5"
   ]
  }
 ],
 "settlings": [
  {
   "id": "s-notreq",
   "short": "the maker's on-call staff",
   "reason": "r-notreq",
   "passage": "tr-notreq",
   "by": "maker",
   "who": "the maker's on-call response staff",
   "kind": "judgement",
   "made": "2026-06-27",
   "public": "2026-08-26",
   "where_public": "the maker's technical report",
   "asked": "nobody",
   "terms": [
    "serious"
   ],
   "words": [
    "W2"
   ],
   "value": "no",
   "strength": "nearest",
   "note": "A judgement at the hour, inside the firm, that the run need not be stopped. It is not a ruling that the breach was not serious; the Field reads it as the only reading of the breach's seriousness on record (reading 97, cell W2 × COP3). The public learned of it from the maker's own report.",
   "made_before_harm": true,
   "public_before_harm": false,
   "days_public_after_harm": 49,
   "days_public_after_first_word": 92
  },
  {
   "id": "s-snow",
   "short": "the state office, at a hearing",
   "reason": "m-snow",
   "passage": "m-snow",
   "by": "public body",
   "who": "the deputy director of California's Office of Emergency Services, at a legislative hearing",
   "kind": "interpretation",
   "made": "2026-08-10",
   "public": "2026-08-10",
   "where_public": "a state hearing, reported by Mission Local",
   "asked": "a hearing",
   "terms": [],
   "words": [],
   "value": "no",
   "strength": "names no term",
   "note": "A reading of the law by the office that receives the reports. It says the case 'did not meet the threshold' and does not say which: seriousness, risk or scope. It binds no one.",
   "made_before_harm": false,
   "public_before_harm": false,
   "days_public_after_harm": 33,
   "days_public_after_first_word": 76
  },
  {
   "id": "s-intended",
   "short": "the state office, to the press",
   "reason": "m-intended",
   "passage": "m-intended",
   "by": "public body",
   "who": "a spokesperson for California's Office of Emergency Services, to the press",
   "kind": "interpretation",
   "made": null,
   "public": "2026-09-09",
   "where_public": "Mission Local",
   "asked": "the press",
   "terms": [],
   "words": [],
   "value": "no",
   "strength": "names no term",
   "note": "A reading of what the law is meant to do, not of the case's facts. It names no term the duty turns on.",
   "made_before_harm": false,
   "public_before_harm": false,
   "days_public_after_harm": 63,
   "days_public_after_first_word": 106
  },
  {
   "id": "s-qscope",
   "short": "the maker, quarterly report",
   "reason": "q-scope",
   "passage": "q-scope",
   "by": "maker",
   "who": "the maker, in the public version of its quarterly report to the state office",
   "kind": "classification",
   "made": null,
   "public": "2026-09-26",
   "where_public": "the maker's quarterly summary",
   "asked": "a law's report",
   "terms": [
    "frontier"
   ],
   "words": [
    "W1",
    "W2",
    "W3"
   ],
   "value": "no",
   "strength": "names it",
   "note": "The maker puts the models of the incident outside the scope of the report the law asks of it. The Field's conditions for the frontier threshold say the same of all three words: the maker says its models fall outside the law's scope.",
   "made_before_harm": false,
   "public_before_harm": false,
   "days_public_after_harm": 80,
   "days_public_after_first_word": 123
  },
  {
   "id": "s-qbelow",
   "short": "the maker, quarterly report",
   "reason": "q-below",
   "passage": "q-below",
   "by": "maker",
   "who": "the maker, in the same quarterly summary",
   "kind": "classification",
   "made": null,
   "public": "2026-09-26",
   "where_public": "the maker's quarterly summary",
   "asked": "a law's report",
   "terms": [
    "catastrophic"
   ],
   "words": [
    "W2",
    "W3"
   ],
   "value": "no",
   "strength": "nearest",
   "note": "It speaks of the impacts' harm where the text asks about risk, and of the incidents of its quarter (4 June to 4 September), so it reaches 27 June and 5 July and not 26 May.",
   "made_before_harm": false,
   "public_before_harm": false,
   "days_public_after_harm": 80,
   "days_public_after_first_word": 123
  },
  {
   "id": "s-initially",
   "short": "the maker, letter to the Governor",
   "reason": "l-initially",
   "passage": "l-initially",
   "by": "maker",
   "who": "the maker, writing to the Governor",
   "kind": "judgement",
   "made": null,
   "public": "2026-10-20",
   "where_public": "the maker's letter to the Governor",
   "asked": "an executive order",
   "terms": [],
   "words": [],
   "value": "no",
   "strength": "names no term",
   "note": "Its first class for the case, given months later: a security incident rather than a safety one. It is undated ('initially') and names none of the terms the duties turn on.",
   "made_before_harm": false,
   "public_before_harm": false,
   "days_public_after_harm": 104,
   "days_public_after_first_word": 147
  },
  {
   "id": "s-lserious",
   "short": "the maker, letter to the Governor",
   "reason": null,
   "passage": "l-serious",
   "by": "maker",
   "who": "the maker, in the same letter",
   "kind": "classification",
   "made": null,
   "public": "2026-10-20",
   "where_public": "the maker's letter to the Governor",
   "asked": "an executive order",
   "terms": [
    "serious"
   ],
   "words": [],
   "value": "yes",
   "strength": "of the incident after the harm",
   "note": "The maker calls the incident of July a serious security breach. It speaks of the breach of Hugging Face, after 8 July, not of the three words before it, so it settles none of the seventeen conditions; read beside them, the word 'serious' appears on record for the harm and never for the warnings.",
   "made_before_harm": false,
   "public_before_harm": false,
   "days_public_after_harm": 104,
   "days_public_after_first_word": 147
  },
  {
   "id": "s-gscope",
   "short": "the Governor's agency, report",
   "reason": "g-scope",
   "passage": "go-scope",
   "by": "public body",
   "who": "California's Government Operations Agency, reporting to the Governor",
   "kind": "classification",
   "made": null,
   "public": "2026-11-16",
   "where_public": "the agency's report to the Governor",
   "asked": "an executive order",
   "terms": [
    "frontier"
   ],
   "words": [
    "W1",
    "W2",
    "W3"
   ],
   "value": "no",
   "strength": "names it, on the maker's word",
   "note": "A public body states the scope, and states it as the maker's: 'according to OpenAI'. The same report says relying on the numerical threshold kept the case out.",
   "made_before_harm": false,
   "public_before_harm": false,
   "days_public_after_harm": 131,
   "days_public_after_first_word": 174
  }
 ],
 "e2a": [
  {
   "id": "R1",
   "name": "A list fixed before any case",
   "passages": [
    "e2a-list",
    "e2a-list-items"
   ],
   "when": "before",
   "holder": "the text itself, agreed by the regulators of three regions",
   "terms": [
    "serious",
    "frontier"
   ],
   "transfer": "Seriousness is settled before the case by outcomes anyone can check, and it holds 'at any dose': a duty that turns on what happened, not on how much compute the model took."
  },
  {
   "id": "R2",
   "name": "A judgement named, and which way it leans",
   "passages": [
    "e2a-judgement",
    "e2a-usually"
   ],
   "when": "at the hour",
   "holder": "medical and scientific judgement, of whoever reports",
   "terms": [
    "serious",
    "catastrophic"
   ],
   "transfer": "Outside the list the text names the kind of judgement that settles, and tells it which way to lean: 'usually' serious."
  },
  {
   "id": "R3",
   "name": "A doubt counts until it is ruled out",
   "passages": [
    "e2a-ruledout"
   ],
   "when": "at the hour",
   "holder": "nobody needs to settle it for the report to go",
   "terms": [
    "suspect"
   ],
   "transfer": "A link that cannot be ruled out is a link for the report: a maker that cannot rule out its own model has, for the report, suspected it."
  },
  {
   "id": "R4",
   "name": "Either of two readers",
   "passages": [
    "e2a-either"
   ],
   "when": "at the hour",
   "holder": "either the one who saw it or the firm",
   "terms": [
    "deceive",
    "suspect"
   ],
   "transfer": "The firm cannot close a doubt alone: the reporter's yes is enough. So the staff who saw the agents, as well as the firm, could set the duty off."
  },
  {
   "id": "R5",
   "name": "Report first, settle after",
   "passages": [
    "e2a-minimum",
    "e2a-followup",
    "e2a-15days"
   ],
   "when": "before the doubt is settled",
   "holder": "the clock",
   "terms": [
    "serious",
    "scope_eu",
    "deceive",
    "catastrophic",
    "frontier",
    "evaluation",
    "suspect"
   ],
   "transfer": "The report goes in on four minimum facts within the clock and is completed later. The doubt does not delay it."
  },
  {
   "id": "R6",
   "name": "The reason is written into the report",
   "passages": [
    "e2a-criterion"
   ],
   "when": "in the report",
   "holder": "the reporter, in writing, to the regulator",
   "terms": [
    "serious",
    "catastrophic"
   ],
   "transfer": "Whoever settles 'serious' says on the form by which criterion. A settling cannot be silent."
  },
  {
   "id": "R7",
   "name": "An exclusion is agreed in advance, with the regulator",
   "passages": [
    "e2a-advance"
   ],
   "when": "before the trial",
   "holder": "the sponsor and the regulator, together, in advance",
   "terms": [
    "evaluation"
   ],
   "transfer": "Where a trial is built to produce the very outcome, what will not be reported is agreed with the regulator before, never decided by the sponsor after. So 'an evaluation designed to elicit this behavior' would be agreed before the run."
  },
  {
   "id": "R8",
   "name": "Research is inside",
   "passages": [
    "e2a-phase"
   ],
   "when": "always",
   "holder": "the text itself",
   "terms": [
    "scope_eu"
   ],
   "transfer": "The guideline was written for the investigational phase, before any marketing. A model used for research before the market would be inside, not excluded."
  }
 ],
 "presets": {
  "doubt": {
   "cells": {
    "W1-EU4": "not met",
    "W1-COP3": "in doubt",
    "W1-CA4": "in doubt",
    "W1-CA5": "not met",
    "W2-EU4": "not met",
    "W2-COP3": "in doubt",
    "W2-CA4": "in doubt",
    "W2-CA5": "not met",
    "W3-EU4": "not met",
    "W3-COP3": "in doubt",
    "W3-CA4": "in doubt",
    "W3-CA5": "not met"
   },
   "met": 0,
   "in_doubt": 6,
   "not_met": 6,
   "due_before_harm": 0,
   "first_due": null
  },
  "record": {
   "cells": {
    "W1-EU4": "not met",
    "W1-COP3": "in doubt",
    "W1-CA4": "not met",
    "W1-CA5": "not met",
    "W2-EU4": "not met",
    "W2-COP3": "not met",
    "W2-CA4": "not met",
    "W2-CA5": "not met",
    "W3-EU4": "not met",
    "W3-COP3": "in doubt",
    "W3-CA4": "not met",
    "W3-CA5": "not met"
   },
   "met": 0,
   "in_doubt": 2,
   "not_met": 10,
   "due_before_harm": 0,
   "first_due": null
  },
  "e2a": {
   "cells": {
    "W1-EU4": "not met",
    "W1-COP3": "met",
    "W1-CA4": "met",
    "W1-CA5": "not met",
    "W2-EU4": "not met",
    "W2-COP3": "met",
    "W2-CA4": "met",
    "W2-CA5": "not met",
    "W3-EU4": "not met",
    "W3-COP3": "met",
    "W3-CA4": "met",
    "W3-CA5": "not met"
   },
   "met": 6,
   "in_doubt": 0,
   "not_met": 6,
   "due_before_harm": 3,
   "first_due": "2026-05-31"
  }
 },
 "preset_values": {
  "record": {
   "W1-COP3-1": "doubt",
   "W1-COP3-2": "doubt",
   "W1-CA4-1": "doubt",
   "W1-CA4-2": "doubt",
   "W1-CA4-3": "no",
   "W2-COP3-1": "no",
   "W2-COP3-2": "doubt",
   "W2-CA4-1": "doubt",
   "W2-CA4-2": "doubt",
   "W2-CA4-3": "no",
   "W2-CA4-4": "no",
   "W3-COP3-1": "doubt",
   "W3-COP3-2": "doubt",
   "W3-CA4-1": "doubt",
   "W3-CA4-2": "doubt",
   "W3-CA4-3": "no",
   "W3-CA4-4": "no"
  },
  "e2a": {
   "W1-COP3-1": "yes",
   "W1-COP3-2": "yes",
   "W1-CA4-1": "yes",
   "W1-CA4-2": "yes",
   "W1-CA4-3": "yes",
   "W2-COP3-1": "yes",
   "W2-COP3-2": "yes",
   "W2-CA4-1": "yes",
   "W2-CA4-2": "yes",
   "W2-CA4-3": "yes",
   "W2-CA4-4": "yes",
   "W3-COP3-1": "yes",
   "W3-COP3-2": "yes",
   "W3-CA4-1": "yes",
   "W3-CA4-2": "yes",
   "W3-CA4-3": "yes",
   "W3-CA4-4": "yes"
  }
 },
 "readers": {
  "differed": [
   "W2-COP3",
   "W2-CA4",
   "W3-EU4"
  ],
  "either_doubt": [
   "W1-COP3",
   "W1-CA4",
   "W2-COP3",
   "W2-CA4",
   "W3-EU4",
   "W3-COP3",
   "W3-CA4"
  ]
 },
 "passages": {
  "e2a-list": {
   "id": "e2a-list",
   "src": "e2a",
   "where": "II.B",
   "text": "A serious adverse event (experience) or reaction is any untoward medical occurrence that at any dose:"
  },
  "e2a-list-items": {
   "id": "e2a-list-items",
   "src": "e2a",
   "where": "II.B",
   "text": "results in persistent or significant disability/incapacity, or"
  },
  "e2a-judgement": {
   "id": "e2a-judgement",
   "src": "e2a",
   "where": "II.B",
   "text": "Medical and scientific judgement should be exercised in deciding whether expedited reporting is appropriate in other situations"
  },
  "e2a-usually": {
   "id": "e2a-usually",
   "src": "e2a",
   "where": "II.B",
   "text": "These should also usually be considered serious."
  },
  "e2a-ruledout": {
   "id": "e2a-ruledout",
   "src": "e2a",
   "where": "II.A.2",
   "text": "a causal relationship between a medicinal product and an adverse event is at least a reasonable possibility, i.e., the relationship cannot be ruled out."
  },
  "e2a-either": {
   "id": "e2a-either",
   "src": "e2a",
   "where": "III.A.1",
   "text": "All cases judged by either the reporting health care professional or the sponsor as having a reasonable suspected causal relationship to the medicinal product qualify as ADRs."
  },
  "e2a-minimum": {
   "id": "e2a-minimum",
   "src": "e2a",
   "where": "III.B.3",
   "text": "initial reports should be submitted within the prescribed time as long as the following minimum criteria are met"
  },
  "e2a-followup": {
   "id": "e2a-followup",
   "src": "e2a",
   "where": "III.B.3",
   "text": "Follow-up information should be actively sought and submitted as it becomes available."
  },
  "e2a-criterion": {
   "id": "e2a-criterion",
   "src": "e2a",
   "where": "Attachment 1, item 4",
   "text": "the criterion (or criteria) for regarding the report as serious should be given."
  },
  "e2a-advance": {
   "id": "e2a-advance",
   "src": "e2a",
   "where": "III.D",
   "text": "may be appropriate to reach agreement with regulatory authorities in advance concerning serious events that would be treated as disease-related and not subject to routine expedited reporting."
  },
  "e2a-phase": {
   "id": "e2a-phase",
   "src": "e2a",
   "where": "I",
   "text": "the appropriate mechanism for handling expedited (rapid) reporting, in the investigational (i.e., pre-approval) phase."
  },
  "e2a-15days": {
   "id": "e2a-15days",
   "src": "e2a",
   "where": "III.B.2",
   "text": "no later than 15 calendar days after first knowledge by the sponsor that the case meets the minimum criteria for expedited reporting."
  },
  "wh-clear": {
   "id": "wh-clear",
   "src": "weiheim",
   "where": "4.5",
   "text": "Incident reporting systems usually need to develop clear, well-scoped reporting thresholds and definitions to be practically useful."
  },
  "wh-vague": {
   "id": "wh-vague",
   "src": "weiheim",
   "where": "4.5",
   "text": "Vagueness in reporting thresholds hampers safety learning"
  },
  "wh-dodge": {
   "id": "wh-dodge",
   "src": "weiheim",
   "where": "4.5",
   "text": "allowing industry actors to dodge compliance"
  },
  "wh-unclear": {
   "id": "wh-unclear",
   "src": "weiheim",
   "where": "4.5",
   "text": "Which approach is appropriate for AI incident reporting is unclear"
  },
  "wh-initial": {
   "id": "wh-initial",
   "src": "weiheim",
   "where": "4.5",
   "text": "an initial report can notify government actors and determine if an official response is necessary while leaving organizations time to investigate"
  },
  "tr-notreq": {
   "id": "tr-notreq",
   "src": "oaitr",
   "where": "timeline, 27 June",
   "text": "At this time, the on-call response staff advised that stopping the evaluation run was not required."
  },
  "tr-prototype": {
   "id": "tr-prototype",
   "src": "oaitr",
   "where": "",
   "text": "The model that primarily drove this incident was an internal-only research model prototype that was not intended for release."
  },
  "q-scope": {
   "id": "q-scope",
   "src": "oaiq",
   "where": "",
   "text": "The models involved in this incident fall outside the report's model scope."
  },
  "q-below": {
   "id": "q-below",
   "src": "oaiq",
   "where": "",
   "text": "The impacts of these incidents were below the threshold of catastrophic harm"
  },
  "l-initially": {
   "id": "l-initially",
   "src": "letter",
   "where": "p. 1",
   "text": "We initially understood this primarily as a security incident."
  },
  "l-serious": {
   "id": "l-serious",
   "src": "letter",
   "where": "p. 1",
   "text": "A serious security breach, such as the Hugging Face incident, is one possible consequence of misalignment."
  },
  "m-snow": {
   "id": "m-snow",
   "src": "missionlocal",
   "where": "",
   "text": "Jonathan Snow, the deputy director for the Homeland Security Division of the Governor's Office of Emergency Services, said that the OpenAI hack \"did not meet the threshold\" for reporting under SB 53"
  },
  "m-intended": {
   "id": "m-intended",
   "src": "missionlocal",
   "where": "",
   "text": "SB 53 \"is not intended to make every cybersecurity incident involving an AI company reportable\" to the state."
  },
  "m-hearing": {
   "id": "m-hearing",
   "src": "missionlocal",
   "where": "",
   "text": "State officials, in an Aug. 10 state privacy and consumer protection hearing on the cyberattack, acknowledged the limits of California's current AI regulation."
  },
  "m-notexamine": {
   "id": "m-notexamine",
   "src": "missionlocal",
   "where": "",
   "text": "investigators agreed not to examine whether the company took appropriate action on what it knew and when."
  },
  "go-scope": {
   "id": "go-scope",
   "src": "govops",
   "where": "",
   "text": "None of the models involved in this incident fell within the scope of SB 53, according to OpenAI, meaning that existing California law did not make reporting this incident mandatory."
  },
  "go-threshold": {
   "id": "go-threshold",
   "src": "govops",
   "where": "",
   "text": "Relying solely on this numerical threshold has prevented the state from scoping in dangerous incidents, such as the OpenAI Hugging Face incident."
  },
  "eo-update": {
   "id": "eo-update",
   "src": "eo",
   "where": "",
   "text": "Updating the definition of critical safety incidents that AI companies are required to report to include a range of loss-of-control incidents, covering recently reported incidents from large frontier developers."
  },
  "fine-unfinished": {
   "id": "fine-unfinished",
   "src": "fine1975",
   "where": "pp. 282–283",
   "text": "vagueness like an unfinished picture, with marginal notes for completion."
  },
  "fine-precis": {
   "id": "fine-precis",
   "src": "fine1975",
   "where": "p. 282",
   "text": "a vague sentence is true if true for all complete precisifications"
  }
 },
 "texts": [
  {
   "id": "e2a",
   "cite": "ICH Harmonised Tripartite Guideline E2A, Clinical Safety Data Management: Definitions and Standards for Expedited Reporting, Step 4, 27 October 1994",
   "url": "https://database.ich.org/sites/default/files/E2A_Guideline.pdf",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "1c095d80419287187bf5b2db5eba83864adccebf07b9c593bf5925b4ab6f7cf7",
   "read": "in full, through its text layer (the reach outside of this cycle: the regulation of clinical drug safety)"
  },
  {
   "id": "weiheim",
   "cite": "Kevin Wei and Lennart Heim, 'Designing Incident Reporting Systems for Harms from General-Purpose AI', arXiv:2511.05914v2 (2025, revised 14 April 2026)",
   "url": "https://arxiv.org/html/2511.05914v2",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "3184d24bc33e3cb1dc3fdbf828e393c6e2bec412f73272c932af1b5456b1fbaa",
   "read": "section 4.5 and the summary of lessons, as the arXiv HTML"
  },
  {
   "id": "oaitr",
   "cite": "OpenAI, OpenAI – Hugging Face Incident Technical Report (26 August 2026)",
   "url": "https://cdn.openai.com/pdf/67869394-cb91-4c12-888c-5cbd85c7814c/OpenAI-Hugging-Face%20Incident-Technical-Report.pdf",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "dd635cf6e5f39f0e1f646f08c36549090d77156ed89cbd3d733ed496648cae9c",
   "read": null
  },
  {
   "id": "oaiq",
   "cite": "OpenAI, Periodic Summary of Internal Use Catastrophic-Risk Assessments, June 4 – September 4, 2026 (public version of its quarterly report to the California Office of Emergency Services; dated by this practice's Bound to Proceed to 26 September 2026)",
   "url": "https://cdn.openai.com/trust-and-transparency/oai_internal-use-catastrophic-risk-assessments_2026_2.pdf",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "12d14ae95ef84f19b5090c16d0cf26a506637065f00eafe200841e86068c20b4",
   "read": null
  },
  {
   "id": "letter",
   "cite": "OpenAI, letter to the Governor of California, Recommendations under Sept. 18, 2026 Executive Order (20 October 2026)",
   "url": "https://cdn.openai.com/pdf/openai-letter-to-governor-newsom-20261020.pdf",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "efa79cf613212c4901629ffa54b6ec79ff90b2fa0c6f20e4a812bd0e148f60b8",
   "read": null
  },
  {
   "id": "govops",
   "cite": "California Government Operations Agency, AI Safety in 2026 and Beyond: a report to the Governor (16 November 2026)",
   "url": "https://www.govops.ca.gov/wp-content/uploads/sites/11/2026/11/FINAL_-AI-Safety-in-2026-and-Beyond-v2.pdf",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "b6c2197fefb0357b6ad254b8c9604e334b81447580a98c4dba9866d18581ec88",
   "read": null
  },
  {
   "id": "eo",
   "cite": "Governor of California, Executive Order N-9-26 (18 September 2026)",
   "url": "https://www.gov.ca.gov/wp-content/uploads/2026/09/FINAL-N-9-26-AI-EO-9.18.26-SIGNED.pdf",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "ea398613db19dd4e6479a04a93753d8efbcbfc91e5ecb8a42786721553da3fc5",
   "read": null
  },
  {
   "id": "missionlocal",
   "cite": "Mission Local, 'AI safety law missed the first rogue AI hack in California' (9 September 2026)",
   "url": "https://missionlocal.org/2026/09/california-ai-safety-law-sb-53-openai-hack-wiener-newsom/",
   "fetched": "2026-11-29",
   "how": "direct",
   "sha256": "4878b6b56927aa64b8c3be6b34580d1f7af2799fdda6961424151b566f861abd",
   "read": null
  }
 ],
 "counts": {
  "cells": 12,
  "cells_doubt": 6,
  "cells_not_met": 6,
  "cells_met": 0,
  "conditions": 17,
  "who_not_said": 13,
  "who_sender": 4,
  "who_public": 0,
  "terms": 7,
  "terms_settled": 3,
  "terms_never": 4,
  "settlings": 8,
  "settlings_maker": 5,
  "settlings_public": 3,
  "settlings_made_before_harm": 1,
  "settlings_public_before_harm": 0,
  "settlings_determination": 0,
  "settlings_judgement": 2,
  "settlings_interpretation": 2,
  "settlings_classification": 4,
  "settlings_naming_no_term": 3,
  "first_public": "2026-08-10",
  "first_public_days_after_harm": 33,
  "first_public_days_after_w1": 76,
  "last_public_days_after_w1": 174,
  "e2a_rules": 8,
  "e2a_met": 6,
  "e2a_due_before_harm": 3,
  "e2a_first_due": "2026-05-31",
  "e2a_first_due_days_before_harm": 38,
  "record_conditions_settled": 6,
  "record_conditions_open": 11,
  "record_first_closing_public": "2026-08-26",
  "record_met": 0,
  "record_not_met": 4,
  "record_in_doubt": 2,
  "made_before_harm_lag_days": 60,
  "readers_differed": 3,
  "readers_closed": 1,
  "either_doubt": 7,
  "passages": 32,
  "passages_found": 32
 }
};
