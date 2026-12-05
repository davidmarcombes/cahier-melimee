/**
 * Generators — Lire un problème (CE2–CM2): going from the sentences of a word problem to a model, then to
 * the operations. Built on the story engine of problemes.js (same contexts, people, classes, two-step
 * structures), checked by scripts/lib/histoires.js, which reads every statement as the pupil sees it.
 *   autreSens        — a comparison said the other way round (« de plus » ↔ « de moins »), then solved
 *   vraiFauxHistoire — sentences about a story: true, false, or the story does not say (classify)
 *   phrasesInutiles  — tap the sentences that do not help, then solve
 *   ordreHistoire    — a story told out of order: put the moments in order, then the diagram, then solve
 *   queDitLaPhrase   — sentence by sentence: what does it tell? then the question: what do we look for?
 *   calculHistoire   — the calculation the story tells (with a hole), then the one that finds the « ? »
 *   barresUnites     — Singapore unit bars: pick the drawing, the value of one unit, the answer
 *   decoupeProbleme  — a two-step problem: the sentences step 1 needs, step 1, the answer
 *   plusieursFacons  — every worked solution that is right (several are)
 *   trouveErreur     — a worked solution: which step has a calculation error (or none)
 *   lePlan           — a three-step problem: the questions in order, each step, the one-line expression
 *   inventeQuestion  — a story and a calculation: which question does it answer?
 *   histoireQuiChange— the same numbers, the unknown moves: which calculation now?
 *   motsQuiTrompent  — a comparison whose word misleads: who has more, the number line, the calculation
 *   lisPuisCache     — read, hide the story, answer from memory (the relation, not the words), then solve
 *   aQuoiSertCeNombre— what each number counts, what the question looks for, then solve
 *   histoireDuSchema — from a bar schema to the story: build each sentence from word pills, then solve
 *   calculEnLigne    — a two-step problem: write its calculation in one line with pills (brackets), then solve
 *   peutOnRepondre   — can the question be answered? if not, what is missing (a number about someone else)
 *   resteEnContexte  — a division with a remainder in a story: one more box, only the full ones, or what is left
 * Browser: registers into window.AppGenerators (needs _core.js and problemes.js first) · Node: module.exports
 */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const { rand, randItem, shuffle } = node ? require('./_core.js') : root.GenCore;
  const E = node ? require('./problemes.js').engine : root.StoryEngine;
  const { CONTEXTS, PEOPLE, miniSchemaSvg } = E;
  const { cap, nb, S, de, que, agree, qty, they } = E.text;

  // ── Helpers ──────────────────────────────────────────────────────────────
  const numsOf = (html) =>
    [...String(html).matchAll(/<strong>(\d[\d\u00a0 ]*)/g)].map((m) => Number(m[1].replace(/\D/g, '')));
  const plain = (html) => String(html).replace(/<[^>]+>/g, '');
  const otherChild = (people, gender) => {
    const pool = PEOPLE.filter((p) => !people.some((q) => q.name === p.name) && (!gender || p.g === gender));
    return randItem(pool);
  };
  const massOf = (c) => c.mass || de(c.p); // « de billes », « d’argent »
  const combienOf = (c) => (c.money ? 'Combien d’euros' : `Combien ${de(c.p)}`);
  const unitOf = (c) => (c.money ? '€' : c.p);
  const both = (P, Q) => (they(P, Q) === 'elles' ? 'À elles deux' : 'À eux deux');
  // « Il a … » → « Tom a … » (a sentence shown alone)
  const named = (fact, P) => fact.replace(/^(Il|Elle) /, `${P.name} `);
  const story = (facts, q) => `<p>${facts.join(' ')}</p>${q ? `<p>${q}</p>` : ''}`;
  const pickClasses = (params, all, name) => {
    const classes = [].concat(params.classes ?? all).filter((c) => all.includes(c));
    if (!classes.length) throw new Error(`${name}: classes among ${all.join(', ')}`);
    return classes;
  };

  const generators = {};

  // ── autreSens ────────────────────────────────────────────────────────────
  generators.autreSens = {
    // autreSens (CE2–CM2): « Tom a 4 billes de plus que Léa » — which sentence says the same thing, starting
    // with Léa (« Léa a 4 billes de moins que Tom »; traps: the same word kept, the number given to Léa, for
    // « fois » the additive look-alike), who has more, then the whole story to solve (story-steps).
    // params: classes (among A3.2, A3.3, M2.1, M2.3), number params of histoireProbleme
    generate(params = {}) {
      const classes = pickClasses(params, ['A3.2', 'A3.3', 'M2.1', 'M2.3'], 'autreSens');
      const s = E.situation({ ...params, classes });
      const c = CONTEXTS[s.ctx];
      const [P, Q] = s.people;
      const rel = named(s.facts[1], P);
      const mult = /fois/.test(plain(rel));
      const k = numsOf(rel)[0];
      const dir = / plus /.test(plain(rel)) ? 'plus' : 'moins';
      const opp = dir === 'plus' ? 'moins' : 'plus';
      const [who, of] = s.cls === 'A3.2' || s.cls === 'M2.1' ? [Q, P] : [P, Q];
      const say = (a, b, d, asMult) =>
        asMult
          ? `${a.name} a ${S(`${k} fois`)} ${d} ${massOf(c)} ${que(b.name)}.`
          : `${a.name} a ${S(qty(c, k))} de ${d} ${que(b.name)}.`;
      const right = say(of, who, opp, mult);
      const wrong = [say(of, who, dir, mult), mult ? say(of, who, opp, false) : `${of.name} a ${S(qty(c, k))}.`];
      const choices = shuffle([right, ...wrong]);
      const names = shuffle([P.name, Q.name]);
      const more = dir === 'plus' ? who.name : of.name;
      return {
        type: 'story-steps',
        title: 'Dis-le dans l’autre sens',
        ss: {
          stages: [
            {
              html: `<p class="text-xl">${rel}</p>`,
              ask: {
                kind: 'choice',
                text: `Quelle phrase dit la même chose, en commençant par ${of.name}\u00a0?`,
                choices,
                answer: choices.indexOf(right),
                done: '{}',
              },
            },
            {
              html: `<p class="text-xl">${rel}</p>`,
              ask: {
                kind: 'choice',
                text: `Qui a le plus ${massOf(c)}\u00a0?`,
                choices: names,
                answer: names.indexOf(more),
                done: '{} en a le plus.',
              },
            },
            {
              html: story(s.facts, s.question),
              ask: {
                kind: 'number',
                text: 'Voici toute l’histoire. Réponds à la question.',
                answer: String(s.answer),
                unit: unitOf(c),
                ...(s.traps.length && { traps: s.traps }),
              },
            },
          ],
        },
      };
    },
  };

  // ── vraiFauxHistoire ─────────────────────────────────────────────────────
  // What a story's numbers say: every child's quantity (two children), or the start, change and end (one)
  function known(s) {
    const n = numsOf(s.facts.join(' '));
    const [P, Q] = s.people;
    switch (s.cls) {
      case 'A1.1':
        return { have: { [P.name]: n[0], [Q.name]: n[1] } };
      case 'A1.2':
        return { have: { [P.name]: n[1], [Q.name]: n[0] - n[1] } };
      case 'A3.1':
      case 'M2.2':
        return { have: { [P.name]: n[0], [Q.name]: n[1] } };
      case 'A3.2':
      case 'A3.3':
      case 'M2.1':
      case 'M2.3':
        return { have: { [P.name]: n[0], [Q.name]: s.answer } };
      case 'A2.1':
        return { start: n[0], t: n[1], end: s.answer, up: true };
      case 'A2.2':
        return { start: n[0], t: n[1], end: s.answer, up: false };
      case 'A2.4':
        return { start: s.answer, t: n[0], end: n[1], up: s.sign === '+' };
      default:
        return null;
    }
  }

  generators.vraiFauxHistoire = {
    // vraiFauxHistoire (CE2–CM2): a story, then sentences to sort into « Vrai », « Faux », « On ne sait pas »
    // (classify, stacked): who has more, a child's quantity (the false one is what a keyword reading
    // gives), « à eux deux, plus de … », the gap, start / end of a change, the change's verb; « on ne sait
    // pas »: a child who is not in the story, an age, tomorrow. params: classes (among A1.1, A1.2, A2.1,
    // A2.2, A2.4, A3.1, A3.2, A3.3, M2.1, M2.3), count (5), number params of histoireProbleme
    generate(params = {}) {
      const ALL = ['A1.1', 'A1.2', 'A2.1', 'A2.2', 'A2.4', 'A3.1', 'A3.2', 'A3.3', 'M2.1', 'M2.3'];
      const classes = pickClasses(params, ALL, 'vraiFauxHistoire');
      const count = Math.max(4, params.count ?? 5);
      for (let tries = 0; tries < 300; tries++) {
        const s = E.situation({ ...params, classes });
        const change = s.cls.startsWith('A2');
        if (!change && s.people.length < 2) continue; // the two-children stories
        const K = known(s);
        const c = CONTEXTS[s.ctx];
        const [P, Q] = s.people;
        const X = (v) => S(qty(c, v));
        const mass = massOf(c);
        const T = [];
        const F = [];
        const U = [];
        const Z = otherChild(s.people);
        const off = (v) => (v > 12 ? v + randItem([-10, 10]) : v + randItem([1, 2, 3]));
        U.push(`${P.name} a ${S(`${rand(7, 11)} ans`)}.`);
        if (change) {
          const { start, t, end, up } = K;
          const ch = up ? c.gain : c.loss;
          const other = up ? c.loss : c.gain;
          const n = P.name;
          (up ? F : T).push(`Au début, ${n} avait plus ${mass} qu’à la fin.`);
          (up ? T : F).push(`À la fin, ${n} a plus ${mass} qu’au début.`);
          T.push(`À la fin, ${n} a ${X(end)}.`);
          // the keyword reading: the other operation on the two numbers of the story
          const naiveEnd = up ? start - t : start + t;
          F.push(`À la fin, ${n} a ${X(naiveEnd > 1 && naiveEnd !== end ? naiveEnd : off(end))}.`);
          T.push(`Au début, ${n} avait ${X(start)}.`);
          const naiveStart = s.cls === 'A2.4' ? (up ? end + t : end - t) : off(start);
          F.push(`Au début, ${n} avait ${X(naiveStart > 1 && naiveStart !== start ? naiveStart : off(start))}.`);
          T.push(`${n} a ${ch.pp} ${X(t)}.`);
          F.push(`${n} a ${other.pp} ${X(t)}.`);
          U.push(`${Z.name} a ${ch.pp} ${X(t)}.`, `Demain, ${n} aura plus ${mass} qu’aujourd’hui.`);
        } else {
          const h = K.have;
          if (h[P.name] === h[Q.name]) continue;
          const [hi, lo] = h[P.name] > h[Q.name] ? [P, Q] : [Q, P];
          T.push(`${hi.name} a plus ${mass} ${que(lo.name)}.`, `${lo.name} a moins ${mass} ${que(hi.name)}.`);
          F.push(`${lo.name} a plus ${mass} ${que(hi.name)}.`, `${hi.name} a moins ${mass} ${que(lo.name)}.`);
          // the child the question asks about (the second one): its true quantity, a keyword one
          const asked = Q;
          T.push(`${asked.name} a ${X(h[asked.name])}.`);
          const [x, y] = numsOf(s.facts.join(' '));
          const naive = [x + y, Math.abs(x - y), x * y].find((v) => v > 1 && v !== h[asked.name] && v <= 2 * (x + y));
          F.push(`${asked.name} a ${X(naive ?? off(h[asked.name]))}.`);
          const tot = h[P.name] + h[Q.name];
          const step = tot > 50 ? 10 : 2;
          const below = Math.max(1, tot - step * rand(1, 2));
          const above = tot + step * rand(1, 2);
          T.push(`${both(P, Q)}, ${P.name} et ${Q.name} ont plus de ${X(below)}.`);
          F.push(`${both(P, Q)}, ${P.name} et ${Q.name} ont plus de ${X(above)}.`);
          const gap = h[hi.name] - h[lo.name];
          if (!s.cls.startsWith('M')) {
            T.push(`${hi.name} a ${X(gap)} de plus ${que(lo.name)}.`);
            F.push(`${lo.name} a ${X(gap)} de plus ${que(hi.name)}.`);
          }
          U.push(`${Z.name} a plus ${mass} ${que(P.name)}.`, `Demain, ${Q.name} aura ${X(off(h[Q.name]))}.`);
        }
        // at least one of each box, the rest true or false
        const nu = count >= 5 ? rand(1, 2) : 1;
        const t = shuffle(T);
        const f = shuffle(F);
        const u = shuffle(U).slice(0, nu);
        const rest = count - nu;
        const nt = rand(1, rest - 1);
        if (t.length < nt || f.length < rest - nt) continue;
        const pick = [
          ...t.slice(0, nt).map((x) => ({ html: x, cat: 'vrai' })),
          ...f.slice(0, rest - nt).map((x) => ({ html: x, cat: 'faux' })),
          ...u.map((x) => ({ html: x, cat: 'nsp' })),
        ];
        if (new Set(pick.map((p) => plain(p.html))).size < pick.length) continue;
        return {
          type: 'classify',
          title: 'Vrai, faux ou on ne sait pas\u00a0?',
          classifyStack: true,
          body: `<blockquote style="font-style: normal; font-size: 1.125rem; color: var(--ct)">${s.facts.join(' ')}</blockquote>`,
          categories: [
            { id: 'vrai', label: '✅ Vrai' },
            { id: 'faux', label: '❌ Faux' },
            { id: 'nsp', label: '🤷 L’histoire ne le dit pas' },
          ],
          items: shuffle(pick),
        };
      }
      throw new Error('vraiFauxHistoire: no story');
    },
  };

  // ── phrasesInutiles ──────────────────────────────────────────────────────
  generators.phrasesInutiles = {
    // phrasesInutiles (CE2–CM2): a story with 1–2 sentences that do not help (an age, the class, the
    // break's length, other things the child has, another child's quantity): tap them (multi), then solve
    // (story-steps). params: etapes (true: two-step stories, problemeEtapes' structures), inutiles (1 | 2 |
    // [1, 2]), classes / structures, number params
    generate(params = {}) {
      for (let tries = 0; tries < 200; tries++) {
        let facts;
        let question;
        let answer;
        let people;
        let c;
        if (params.etapes) {
          const s = E.twoStep(params);
          ({ facts, people, c } = s);
          question = s.final.q;
          answer = s.final.v;
        } else {
          const s = E.situation(params);
          ({ facts, question, answer, people } = s);
          c = CONTEXTS[s.ctx];
        }
        // every sentence of the story holds a number (no « Ses billes sont rouges ou bleues. »)
        if (facts.some((f) => !/<strong>\d/.test(f))) continue;
        const P = people[0];
        const things = c.money ? ['crayons', 'feutres', 'bonnets'] : ['ballons', 'crayons', 'livres'];
        const pool = [
          `${P.name} a ${S(`${rand(7, 11)} ans`)}.`,
          `Dans la classe de ${P.name}, il y a ${S(`${rand(19, 28)} élèves`)}.`,
          `La récréation dure ${S(`${randItem([10, 15, 20])} minutes`)}.`,
          `${P.name} a aussi ${S(`${rand(2, 6)} ${randItem(things)}`)}.`,
        ];
        // another child with the same things: only when no « en tout » counts every child, and of a gender
        // no « il / elle » of the story could mean
        const all = `${facts.join(' ')} ${question}`;
        const genders = new Set(people.map((p) => p.g));
        if (!/ en tout| ont-(ils|elles)|chaque ami|à (eux|elles) deux|partag/.test(all) && genders.size === 1) {
          const Z = otherChild(people, P.g === 'f' ? 'm' : 'f');
          const v = rand(Math.max(2, Math.floor(answer / 3)), Math.max(5, answer));
          pool.push(`${Z.name} a ${S(qty(c, v))}.`);
        }
        const k = randItem([].concat(params.inutiles ?? [1, 2]));
        const extra = shuffle(pool).slice(0, k);
        // put each one before a sentence that starts with a name (never between a name and its « il / elle »),
        // or at the end of the facts
        const out = facts.slice();
        for (const x of extra) {
          const spots = [];
          for (let i = 0; i <= out.length; i++)
            if (i === out.length || !/^(Il|Elle) |^[^,]+, (il|elle) /.test(plain(out[i]))) spots.push(i);
          const at = randItem(spots);
          out.splice(at, 0, x);
        }
        if (/^(Il|Elle) /.test(plain(out[0]))) continue;
        const useless = out.map((f, i) => (extra.includes(f) ? i : -1)).filter((i) => i >= 0);
        return {
          type: 'story-steps',
          title: 'Ce qui ne sert pas',
          ss: {
            stages: [
              {
                html: `<p><strong>La question\u00a0:</strong> ${question}</p>`,
                ask: {
                  kind: 'multi',
                  text: 'Touche les phrases qui ne servent pas pour répondre à la question.',
                  choices: out,
                  answer: useless,
                  hintExtra: 'Une phrase que tu as touchée sert pour répondre. Relis la question.',
                  hintMissing: 'Il reste une phrase qui ne sert pas.',
                  done: 'Ne sert pas\u00a0: {}',
                },
              },
              {
                html: story(out, question),
                ask: {
                  kind: 'number',
                  text: 'Maintenant, réponds à la question.',
                  answer: String(answer),
                  unit: unitOf(c),
                },
              },
            ],
          },
        };
      }
      throw new Error('phrasesInutiles: no story');
    },
  };

  // ── ordreHistoire ────────────────────────────────────────────────────────
  const MOMENTS = {
    jour: ['Ce matin', 'À midi', 'Ce soir'],
    partie: ['Au début de la partie', 'Au milieu de la partie', 'À la fin de la partie'],
  };
  const low = (m) => m.charAt(0).toLowerCase() + m.slice(1);

  generators.ordreHistoire = {
    // ordreHistoire (CE2–CM2): a story told out of order (« Ce soir, Léo a 23 billes. À midi, il a gagné
    // 8 billes. ») — first put its moments in order (order: the events and the one asked, « ? »), then
    // (one change) build the before → change → after diagram, or (two changes, dimanche soir → mardi
    // soir) find the middle day, then answer (story-steps). params: changes (1 | 2 | [1, 2]), ask (debut |
    // fin | change, or a list; two changes: debut | fin), number params
    generate(params = {}) {
      const changes = randItem([].concat(params.changes ?? 1));
      const names = [].concat(params.contexts ?? Object.keys(CONTEXTS));
      for (let tries = 0; tries < 300; tries++) {
        const ctx = randItem(names);
        const c = CONTEXTS[ctx];
        const P = randItem(PEOPLE);
        const n = P.name;
        const max = Math.min(params.max ?? 100, c.cap);
        const min = Math.min(params.min ?? 2, Math.floor(max / 8));
        const X = (v) => S(qty(c, v));
        const unknownX = () => S(c.money ? '? €' : `? ${c.p}`);
        const combien = combienOf(c);
        if (changes === 1) {
          const ask = randItem([].concat(params.ask ?? ['debut', 'fin', 'change']));
          const up = rand(0, 1) === 1;
          const ch = up ? c.gain : c.loss;
          const a = rand(up ? min : 2 * min, max - (up ? min : 0));
          const t = up ? rand(min, max - a) : rand(min, a - min);
          const end = up ? a + t : a - t;
          if (![a, t, end].every((v) => v >= 2 && v <= max) || new Set([a, t, end]).size < 3) continue;
          const M = ctx === 'points' ? MOMENTS.partie : MOMENTS.jour;
          // the events in time order: [moment, sentence with the subject left out, card]
          const ev = [
            { m: M[0], say: (who) => `${M[0]}, ${who} avait ${ask === 'debut' ? null : X(a)}.`, v: a, key: 'start' },
            {
              m: M[1],
              say: (who) => `${M[1]}, ${who} a ${ch.pp} ${ask === 'change' ? null : X(t)}${ch.to || ''}.`,
              v: t,
              key: 'change',
            },
            { m: M[2], say: (who) => `${M[2]}, ${who} a ${ask === 'fin' ? null : X(end)}.`, v: end, key: 'end' },
          ];
          const askKey = { debut: 'start', change: 'change', fin: 'end' }[ask];
          const told = ev.filter((e) => e.key !== askKey);
          // told the other way round: the later one first
          told.reverse();
          const facts = told.map((e, i) => e.say(i === 0 ? n : P.pr));
          const question =
            ask === 'debut'
              ? `${combien} ${n} avait-${P.pr} ${low(M[0])}\u00a0?`
              : ask === 'fin'
                ? `${combien} ${n} a-t-${P.pr} ${low(M[2])}\u00a0?`
                : `${combien} ${n} a-t-${P.pr} ${agree(ch.pp, c)} ${low(M[1])}\u00a0?`;
          const cards = ev.map((e) => {
            const html = e.say(n).replace('null', unknownX());
            return html;
          });
          const order = shuffle([0, 1, 2]);
          if (order.every((x, i) => x === i)) order.reverse();
          const answer = [0, 1, 2].map((i) => order.indexOf(i));
          const slots = {
            start: askKey === 'start' ? '?' : nb(a),
            change: askKey === 'change' ? '?' : nb(t),
            end: askKey === 'end' ? '?' : nb(end),
          };
          const sign = up ? '+' : '−';
          const ans = { start: a, change: t, end }[askKey];
          const st = story(facts, question);
          return {
            type: 'story-steps',
            title: 'Remets l’histoire dans l’ordre',
            ss: {
              stages: [
                {
                  html: st,
                  ask: {
                    kind: 'order',
                    text: 'L’histoire ne dit pas les choses dans l’ordre. Touche ce qui se passe en premier, puis la suite.',
                    choices: order.map((i) => cards[i]),
                    answer,
                    hint: `Regarde les moments\u00a0: ${low(M[0])}, puis ${low(M[1])}, puis ${low(M[2])}.`,
                    done: 'Remis dans l’ordre.',
                  },
                },
                {
                  html: st,
                  ask: {
                    kind: 'diagram',
                    text: 'Construis le schéma\u00a0: un nombre, puis sa case\u00a0; + ou − sur la flèche.',
                    slots,
                    sign,
                    labels: [M[0], M[2]],
                    chips: shuffle(['?', ...Object.values(slots).filter((x) => x !== '?')]),
                    done: 'Ton schéma est juste.',
                  },
                },
                {
                  html: st + E.diagramHtml({ ...slots, sign }, [M[0], M[2]]),
                  ask: { kind: 'number', text: 'Calcule ce que cache le ?.', answer: String(ans), unit: unitOf(c) },
                },
              ],
            },
          };
        }
        // two changes: dimanche soir, lundi, mardi, mardi soir
        const ask = randItem([].concat(params.ask ?? ['debut', 'fin']).filter((x) => x !== 'change'));
        const up1 = rand(0, 1) === 1;
        const up2 = rand(0, 1) === 1;
        const a = rand(min, max - min);
        const t1 = up1 ? rand(min, Math.max(min, max - a)) : rand(min, Math.max(min, a - min));
        const b = a + (up1 ? t1 : -t1);
        const t2 = up2 ? rand(min, Math.max(min, max - b)) : rand(min, Math.max(min, b - min));
        const f = b + (up2 ? t2 : -t2);
        const vals = [a, t1, b, t2, f];
        if (vals.some((v) => v < 2 || v > max) || new Set(vals).size < 5) continue;
        const ch1 = up1 ? c.gain : c.loss;
        const ch2 = up2 ? c.gain : c.loss;
        const ev = [
          {
            m: 'Dimanche soir',
            say: (w) => `Dimanche soir, ${w} avait ${ask === 'debut' ? null : X(a)}.`,
            key: 'start',
          },
          { m: 'Lundi', say: (w) => `Lundi, ${w} a ${ch1.pp} ${X(t1)}${ch1.to || ''}.`, key: 'lundi' },
          { m: 'Mardi', say: (w) => `Mardi, ${w} a ${ch2.pp} ${X(t2)}${ch2.to || ''}.`, key: 'mardi' },
          { m: 'Mardi soir', say: (w) => `Mardi soir, ${w} a ${ask === 'fin' ? null : X(f)}.`, key: 'end' },
        ];
        const askKey = ask === 'debut' ? 'start' : 'end';
        const told = ev.filter((e) => e.key !== askKey);
        let tOrder = shuffle(told.slice());
        for (let j = 0; j < 10 && tOrder.every((e, i) => e === told[i]); j++) tOrder = shuffle(told.slice());
        if (tOrder.every((e, i) => e === told[i])) tOrder.reverse();
        const facts = tOrder.map((e, i) => e.say(i === 0 ? n : P.pr));
        const question =
          ask === 'debut'
            ? `${combien} ${n} avait-${P.pr} dimanche soir\u00a0?`
            : `${combien} ${n} a-t-${P.pr} mardi soir\u00a0?`;
        const cards = ev.map((e) => e.say(n).replace('null', unknownX()));
        let order = shuffle([0, 1, 2, 3]);
        if (order.every((x, i) => x === i)) order = [1, 0, 3, 2];
        const answer = [0, 1, 2, 3].map((i) => order.indexOf(i));
        const st = story(facts, question);
        const unit = unitOf(c);
        return {
          type: 'story-steps',
          title: 'Remets l’histoire dans l’ordre',
          ss: {
            stages: [
              {
                html: st,
                ask: {
                  kind: 'order',
                  cols: true,
                  text: 'L’histoire ne dit pas les choses dans l’ordre. Touche ce qui se passe en premier, puis la suite.',
                  choices: order.map((i) => cards[i]),
                  answer,
                  hint: 'Regarde les jours\u00a0: dimanche soir, puis lundi, puis mardi, puis mardi soir.',
                  done: 'Remis dans l’ordre.',
                },
              },
              {
                html: st,
                ask: {
                  kind: 'number',
                  text: `Étape 1\u00a0: ${combien} ${n} avait-${P.pr} lundi soir\u00a0?`,
                  answer: String(b),
                  unit,
                  done: `Lundi soir\u00a0: {}\u00a0${unit}`,
                },
              },
              {
                html: st,
                ask: {
                  kind: 'number',
                  text: 'Étape 2\u00a0: maintenant, réponds à la question de l’histoire.',
                  answer: String(ask === 'debut' ? a : f),
                  unit,
                },
              },
            ],
          },
        };
      }
      throw new Error('ordreHistoire: no numbers');
    },
  };

  // ── queDitLaPhrase ───────────────────────────────────────────────────────
  // What each sentence of a story tells (its role), and the question's; the labels say it with the names
  function roles(s) {
    const c = CONTEXTS[s.ctx];
    const [P, Q] = s.people;
    const n = P.name;
    const m = Q && Q.name;
    const L = {
      have: (x) => `Ce que ${x} a`,
      whole: () => `Ce qu’${they(P, Q)} ont ensemble`,
      start: () => `Ce que ${n} avait au début`,
      change: (up) => `Ce que ${n} ${up ? c.gain.pres : c.loss.pres}`,
      end: () => `Ce que ${n} a à la fin`,
      gap: (x, y) => `Combien ${x} a de plus ${que(y)}`,
      ratio: (x, y) => `Combien de fois plus ${x} a ${que(y)}`,
      groups: (p) => `Le nombre de ${p}`,
      each: () => (c.money ? null : `Combien il y a dans ${c.box.f ? 'une' : 'un'} ${c.box.s}`),
      total: () => (c.money ? `Ce que ${n} paie` : 'Combien il y a en tout'),
    };
    const plusWord = / de plus | fois plus /.test(plain(s.facts.join(' ')));
    switch (s.cls) {
      case 'A1.1':
        return { facts: [L.have(n), L.have(m)], q: L.whole(), extra: [] };
      case 'A1.2':
        return { facts: [L.whole(), L.have(n)], q: L.have(m), extra: [] };
      case 'A2.1':
        return { facts: [L.start(), L.change(true)], q: L.end(), extra: [L.change(false)] };
      case 'A2.2':
        return { facts: [L.start(), L.change(false)], q: L.end(), extra: [L.change(true)] };
      case 'A2.3': {
        const up = s.sign === '+';
        return { facts: [L.start(), L.end()], q: L.change(up), extra: [L.change(!up)] };
      }
      case 'A2.4': {
        const up = s.sign === '+';
        return { facts: [L.change(up), L.end()], q: L.start(), extra: [L.change(!up)] };
      }
      case 'A3.1':
        return { facts: [L.have(n), L.have(m)], q: L.gap(m, n), extra: [L.gap(n, m)] };
      case 'A3.2':
        // « m a … de plus que n »
        return {
          facts: [L.have(n), plusWord ? L.gap(m, n) : L.gap(n, m)],
          q: L.have(m),
          extra: [plusWord ? L.gap(n, m) : L.gap(m, n)],
        };
      case 'A3.3':
        // « Il (n) a … de plus que m »
        return {
          facts: [L.have(n), plusWord ? L.gap(n, m) : L.gap(m, n)],
          q: L.have(m),
          extra: [plusWord ? L.gap(m, n) : L.gap(n, m)],
        };
      case 'M2.1':
        return {
          facts: [L.have(n), plusWord ? L.ratio(m, n) : L.ratio(n, m)],
          q: L.have(m),
          extra: [plusWord ? L.ratio(n, m) : L.ratio(m, n)],
        };
      case 'M2.3':
        return {
          facts: [L.have(n), plusWord ? L.ratio(n, m) : L.ratio(m, n)],
          q: L.have(m),
          extra: [plusWord ? L.ratio(m, n) : L.ratio(n, m)],
        };
      case 'M2.2':
        return { facts: [L.have(n), L.have(m)], q: L.ratio(m, n), extra: [L.ratio(n, m)] };
      case 'M1.1': {
        if (c.money) {
          const it = c.items.find(([sg]) => s.facts[1].includes(`Chaque ${sg} `));
          return {
            facts: [L.groups(it[1]), `Le prix d’${it[2] === 'Une' ? 'une' : 'un'} ${it[0]}`],
            q: L.total(),
            extra: [],
          };
        }
        return { facts: [L.groups(c.box.p), L.each()], q: L.total(), extra: [] };
      }
      case 'M1.3': {
        if (!c.money) return null;
        const it = c.items.find(([sg]) => s.facts[1].includes(` ${sg} coûte`));
        return {
          facts: [L.have(n), `Le prix d’${it[2] === 'Une' ? 'une' : 'un'} ${it[0]}`],
          q: L.groups(it[1]),
          extra: [],
        };
      }
      default:
        return null;
    }
  }
  const mark = (html) =>
    `<mark class="rounded px-1 bg-amber-200 dark:bg-amber-700/60 text-content-default">${html}</mark>`;

  generators.queDitLaPhrase = {
    // queDitLaPhrase (CE2–CM2): the story with one sentence highlighted at a time — « Que nous dit la phrase
    // surlignée ? » (what it tells: what a child has, the gap and who has more, the start / change / end,
    // the number of groups, the price of one…; the same choices at every sentence, plus the gap the wrong
    // way round), then the question highlighted — « Que cherche-t-on ? » — then the answer (story-steps).
    // params: classes (among A1.1, A1.2, A2.1–A2.4, A3.1–A3.3, M1.1, M1.3 (money), M2.1–M2.3), number params
    generate(params = {}) {
      const ALL = [
        'A1.1',
        'A1.2',
        'A2.1',
        'A2.2',
        'A2.3',
        'A2.4',
        'A3.1',
        'A3.2',
        'A3.3',
        'M1.1',
        'M1.3',
        'M2.1',
        'M2.2',
        'M2.3',
      ];
      const classes = pickClasses(params, ALL, 'queDitLaPhrase');
      for (let tries = 0; tries < 200; tries++) {
        const s = E.situation({ ...params, classes });
        let facts = s.facts.slice();
        // « Léa a 12 billes et Tom a 8 billes. » → two sentences
        if (s.cls === 'A1.1') {
          if (s.people.length < 2) continue;
          const m = facts[0].match(/^(.*?) et (\S+ a .*)$/);
          facts = [`${m[1]}.`, m[2]];
        }
        if (facts.length !== 2 || facts.some((f) => numsOf(f).length !== 1)) continue;
        const R = roles({ ...s, facts });
        if (!R || R.facts.some((x) => !x)) continue;
        const labels = shuffle([...new Set([...R.facts, R.q, ...R.extra])]);
        if (labels.length < 3) continue;
        const html = (k) =>
          `<p>${facts.map((f, i) => (i === k ? mark(f) : f)).join(' ')}</p><p>${k === 2 ? mark(s.question) : s.question}</p>`;
        const stages = facts.map((f, k) => ({
          html: html(k),
          ask: {
            kind: 'choice',
            text: 'Que nous dit la phrase surlignée\u00a0?',
            choices: labels,
            answer: labels.indexOf(R.facts[k]),
            done: `Phrase ${k + 1}\u00a0: {}`,
          },
        }));
        stages.push({
          html: html(2),
          ask: {
            kind: 'choice',
            text: 'Et la question\u00a0: que cherche-t-on\u00a0?',
            choices: labels,
            answer: labels.indexOf(R.q),
            done: 'On cherche\u00a0: {}',
          },
        });
        stages.push({
          html: html(-1),
          ask: {
            kind: 'number',
            text: 'Maintenant, calcule.',
            answer: String(s.answer),
            unit: unitOf(CONTEXTS[s.ctx]),
          },
        });
        return { type: 'story-steps', title: 'Que dit cette phrase\u00a0?', ss: { stages } };
      }
      throw new Error('queDitLaPhrase: no story');
    },
  };

  // ── calculHistoire ───────────────────────────────────────────────────────
  // The calculation the story tells (a hole where the unknown is), its look-alikes (false for the answer),
  // the calculation that finds the « ? » and its look-alike
  function holes(s) {
    const [x, y] = numsOf(s.facts.join(' ')).map(nb);
    const plus = / de plus | fois plus /.test(plain(s.facts.join(' ')));
    switch (s.cls) {
      case 'A1.2':
        // whole x, part y
        return {
          story: `${y} + ? = ${x}`,
          look: [`${x} + ${y} = ?`, `? − ${y} = ${x}`],
          find: `${x} − ${y} = ?`,
          other: [`${x} + ${y} = ?`],
        };
      case 'A2.3': {
        const up = s.sign === '+';
        const [a, b] = [x, y];
        return {
          story: `${a} ${up ? '+' : '−'} ? = ${b}`,
          look: [`${a} + ${b} = ?`, `${a} ${up ? '−' : '+'} ? = ${b}`],
          find: up ? `${b} − ${a} = ?` : `${a} − ${b} = ?`,
          other: [`${a} + ${b} = ?`],
        };
      }
      case 'A2.4': {
        const up = s.sign === '+';
        return {
          story: `? ${up ? '+' : '−'} ${x} = ${y}`,
          look: [`${y} ${up ? '+' : '−'} ${x} = ?`, `? ${up ? '−' : '+'} ${x} = ${y}`],
          find: `${y} ${up ? '−' : '+'} ${x} = ?`,
          other: [`${y} ${up ? '+' : '−'} ${x} = ?`],
        };
      }
      case 'A3.1':
        return {
          story: `${x} + ? = ${y}`,
          look: [`${x} + ${y} = ?`, `? + ${y} = ${x}`],
          find: `${y} − ${x} = ?`,
          other: [`${y} + ${x} = ?`],
        };
      case 'A3.3':
        // the known child (x) has y more / fewer than the one asked
        return {
          story: `? ${plus ? '+' : '−'} ${y} = ${x}`,
          look: [`${x} ${plus ? '+' : '−'} ${y} = ?`, `? ${plus ? '−' : '+'} ${y} = ${x}`],
          find: `${x} ${plus ? '−' : '+'} ${y} = ?`,
          other: [`${x} ${plus ? '+' : '−'} ${y} = ?`],
        };
      case 'M1.2':
        // x shared between y friends
        return {
          story: `${y} × ? = ${x}`,
          look: [`${x} × ${y} = ?`, `${y} + ? = ${x}`],
          find: `${x} ÷ ${y} = ?`,
          other: [`${x} × ${y} = ?`],
        };
      case 'M1.3':
        // x in boxes of y (or x € and one costs y)
        return {
          story: `? × ${y} = ${x}`,
          look: [`${x} × ${y} = ?`, `? + ${y} = ${x}`],
          find: `${x} ÷ ${y} = ?`,
          other: [`${x} × ${y} = ?`],
        };
      case 'M2.3':
        return {
          story: `? ${plus ? '×' : '÷'} ${y} = ${x}`,
          look: [`${x} ${plus ? '×' : '÷'} ${y} = ?`, `? + ${y} = ${x}`],
          find: `${x} ${plus ? '÷' : '×'} ${y} = ?`,
          other: [`${x} ${plus ? '×' : '÷'} ${y} = ?`],
        };
      default:
        return null;
    }
  }
  // the value of an equation's sides with « ? » = v (a string calculation, numbers with spaces)
  const calc = (expr, v) => {
    const t = expr
      .replace(/\u00a0/g, '')
      .trim()
      .split(/\s+/)
      .map((x) => (x === '?' ? v : x));
    if (t.length === 1) return Number(t[0]);
    if (t.length !== 3) return NaN;
    const [a, op, b] = [Number(t[0]), t[1], Number(t[2])];
    return op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? a / b : NaN;
  };
  const holds = (eq, v) => {
    const [l, r] = eq.split('=');
    return Math.abs(calc(l, v) - calc(r, v)) < 1e-9;
  };

  generators.calculHistoire = {
    // calculHistoire (CE2–CM2): « Quel calcul à trou raconte l’histoire ? » — the hole where the unknown is
    // (« ? + 8 = 23 » for « il gagne 8, maintenant 23, avant ? »; look-alikes: the keyword calculation and the
    // other operation, both false), then « Quel calcul trouve le ? » (« 23 − 8 = ? »), then the result
    // (story-steps). params: classes (among A1.2, A2.3, A2.4, A3.1, A3.3, M1.2, M1.3, M2.3: the stories whose
    // calculation is not the one that finds the answer), number params
    generate(params = {}) {
      const ALL = ['A1.2', 'A2.3', 'A2.4', 'A3.1', 'A3.3', 'M1.2', 'M1.3', 'M2.3'];
      const classes = pickClasses(params, ALL, 'calculHistoire');
      for (let tries = 0; tries < 200; tries++) {
        const s = E.situation({ ...params, classes });
        if (numsOf(s.facts.join(' ')).length !== 2) continue;
        const H = holes(s);
        if (!H) continue;
        const v = s.answer;
        if (!holds(H.story, v) || !holds(H.find, v)) continue;
        if (H.look.some((e) => holds(e, v)) || H.other.some((e) => holds(e, v))) continue;
        const one = shuffle([H.story, ...H.look]);
        const two = shuffle([H.find, ...H.other]);
        if (new Set(one).size < 3 || new Set(two).size < two.length) continue;
        const st = story(s.facts, s.question);
        return {
          type: 'story-steps',
          title: 'Le calcul de l’histoire',
          ss: {
            stages: [
              {
                html: st,
                ask: {
                  kind: 'choice',
                  text: 'Quel calcul à trou raconte l’histoire\u00a0? Le ? est ce que l’on cherche.',
                  choices: one,
                  answer: one.indexOf(H.story),
                  done: 'L’histoire\u00a0: {}',
                },
              },
              {
                html: st,
                ask: {
                  kind: 'choice',
                  text: 'Et pour trouver le ?, quel calcul fais-tu\u00a0?',
                  choices: two,
                  answer: two.indexOf(H.find),
                  done: 'On calcule\u00a0: {}',
                },
              },
              {
                html: st,
                ask: { kind: 'number', text: 'Calcule.', answer: String(v), unit: unitOf(CONTEXTS[s.ctx]) },
              },
            ],
          },
        };
      }
      throw new Error('calculHistoire: no story');
    },
  };

  // ── barresUnites ─────────────────────────────────────────────────────────
  // A unit-bar schema: rows { kind: 'rows', rows: [{ name, units, extra }], total } (one unit = (total −
  // extras) ÷ units) or a fraction bar { kind: 'frac', parts, marked, markLabel, known: 'rest' | 'marked', value }
  function unitValue(sc) {
    if (sc.kind === 'rows') {
      const u = sc.rows.reduce((a, r) => a + r.units, 0);
      const e = sc.rows.reduce((a, r) => a + r.extra, 0);
      return (sc.total - e) / u;
    }
    return sc.value / (sc.known === 'rest' ? sc.parts - sc.marked : sc.marked);
  }
  // Drawn small (three side by side), so a narrow viewBox and big text: names 17, numbers 19
  function unitBarsSvg(sc, unit) {
    const W = 220;
    const F = 'font-family="system-ui,sans-serif"';
    const u0 = unitValue(sc);
    let body = '';
    let h;
    if (sc.kind === 'rows') {
      const X0 = 4 + 9 * Math.max(...sc.rows.map((r) => r.name.length));
      const span = Math.max(...sc.rows.map((r) => r.units * u0 + r.extra));
      const tot = nb(sc.total);
      const k = (W - X0 - 16 - 11 * tot.length) / span;
      sc.rows.forEach((r, i) => {
        const y = 4 + i * 38;
        body += `<text x="${X0 - 4}" y="${y + 21}" text-anchor="end" font-size="16" fill="var(--cs)" ${F}>${r.name}</text>`;
        for (let j = 0; j < r.units; j++)
          body += `<rect x="${X0 + j * u0 * k}" y="${y}" width="${u0 * k}" height="30" rx="3" fill="var(--p)" fill-opacity="0.25" stroke="var(--p)" stroke-width="2"/>`;
        if (r.extra) {
          const x = X0 + r.units * u0 * k;
          const w = Math.max(10 * nb(r.extra).length + 6, r.extra * k);
          body += `<rect x="${x}" y="${y}" width="${w}" height="30" rx="3" fill="var(--a)" fill-opacity="0.3" stroke="var(--a)" stroke-width="2"/><text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" font-size="17" font-weight="700" fill="var(--ct)" ${F}>${nb(r.extra)}</text>`;
        }
      });
      const y1 = 4;
      const y2 = 4 + (sc.rows.length - 1) * 38 + 30;
      const xb = W - 10 - 11 * tot.length;
      body += `<path d="M${xb - 6},${y1} q6,0 6,6 V${(y1 + y2) / 2 - 5} l5,5 l-5,5 V${y2 - 6} q0,6 -6,6" fill="none" stroke="var(--cs)" stroke-width="1.5"/><text x="${xb + 6}" y="${(y1 + y2) / 2 + 6}" font-size="18" font-weight="700" fill="var(--ct)" ${F}>${tot}</text>`;
      h = y2 + 4;
    } else {
      const X0 = 4;
      const w = (W - 2 * X0) / sc.parts;
      for (let j = 0; j < sc.parts; j++) {
        const on = j < sc.marked;
        body += `<rect x="${X0 + j * w}" y="30" width="${w}" height="28" rx="2" fill="${on ? 'var(--a)' : 'var(--p)'}" fill-opacity="${on ? 0.35 : 0.2}" stroke="${on ? 'var(--a)' : 'var(--p)'}" stroke-width="2"/>`;
      }
      // a bracket over (or under) x1…x2; its label at the start, the end or the middle so it stays inside
      const brace = (x1, x2, y, up, label, anchor) => {
        const x = anchor === 'start' ? x1 : anchor === 'end' ? x2 : (x1 + x2) / 2;
        return `<path d="M${x1},${y} ${up ? 'v-5' : 'v5'} H${x2} ${up ? 'v5' : 'v-5'}" fill="none" stroke="var(--cs)" stroke-width="1.5"/><text x="${x}" y="${up ? y - 9 : y + 22}" text-anchor="${anchor}" font-size="16" font-weight="700" fill="var(--ct)" ${F}>${label}</text>`;
      };
      const xm = X0 + sc.marked * w;
      const val = `${nb(sc.value)}${unit === '€' ? '\u00a0€' : ''}`;
      body += brace(X0, xm, 26, true, sc.known === 'marked' ? `${sc.markLabel}\u00a0: ${val}` : sc.markLabel, 'start');
      body += brace(xm, W - X0, 26, true, sc.known === 'rest' ? `reste\u00a0: ${val}` : 'reste', 'end');
      body += brace(X0, W - X0, 62, false, 'au début\u00a0: ?', 'middle');
      h = 90;
    }
    return `<svg viewBox="0 0 ${W} ${h}" width="100%" class="max-h-28" style="max-width:${W * 1.6}px" xmlns="http://www.w3.org/2000/svg" data-units='${JSON.stringify(sc).replace(/'/g, '&#39;')}' role="img" aria-label="Un schéma en barres avec des cases égales">${body}</svg>`;
  }
  const BARRES = ['fois-total', 'somme-ecart', 'fraction-reste'];
  const sameSchema = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  generators.barresUnites = {
    // barresUnites (CM1–CM2): Singapore unit bars. kinds: fois-total (« Tom a 3 fois plus de billes que Léa.
    // À eux deux, ils ont 48 billes. »: 1 + 3 units = 48), somme-ecart (« À eux deux 50. Tom en a 8 de plus
    // que Léa. »: 2 units + 8 = 50), fraction-reste (« Elle a dépensé les 2/5 de son argent. Il lui reste
    // 30 €. »: 3 units = 30). First pick the schema (the others: one unit too few, the extra on the other
    // bar or forgotten, the parts swapped), then the value of one unit, then the answer (story-steps).
    // params: kinds, min, max (the total), maxFactor (5), contexts
    generate(params = {}) {
      const kinds = [].concat(params.kinds ?? BARRES);
      for (const kd of kinds) if (!BARRES.includes(kd)) throw new Error(`barresUnites: unknown kind ${kd}`);
      const names = [].concat(params.contexts ?? Object.keys(CONTEXTS)).filter((k) => k !== 'points');
      for (let tries = 0; tries < 300; tries++) {
        const kind = randItem(kinds);
        const ctx = randItem(names);
        const c = CONTEXTS[ctx];
        const max = Math.min(params.max ?? 100, c.cap);
        const min = params.min ?? 2;
        const [P, Q] = (() => {
          const a = randItem(PEOPLE);
          let b;
          do b = randItem(PEOPLE);
          while (b.name === a.name);
          return [a, b];
        })();
        const X = (v) => S(qty(c, v));
        const combien = combienOf(c);
        let facts;
        let question;
        let right;
        let wrong;
        let answer;
        let unitV;
        if (kind === 'fois-total') {
          const k = rand(2, params.maxFactor ?? 5);
          const u = rand(min, Math.floor(max / (k + 1)));
          const T = u * (k + 1);
          if (u < 2 || T > max) continue;
          facts = [
            `${Q.name} a ${S(`${k} fois`)} plus ${massOf(c)} ${que(P.name)}.`,
            `${both(P, Q)}, ${they(P, Q)} ont ${X(T)}.`,
          ];
          const askP = rand(0, 1) === 1;
          question = `${combien} ${(askP ? P : Q).name} a-t-${(askP ? P : Q).pr}\u00a0?`;
          answer = askP ? u : k * u;
          unitV = u;
          right = {
            kind: 'rows',
            rows: [
              { name: P.name, units: 1, extra: 0 },
              { name: Q.name, units: k, extra: 0 },
            ],
            total: T,
          };
          wrong = [
            {
              kind: 'rows',
              rows: [
                { name: P.name, units: k, extra: 0 },
                { name: Q.name, units: 1, extra: 0 },
              ],
              total: T,
            },
            {
              kind: 'rows',
              rows: [
                { name: P.name, units: 1, extra: 0 },
                { name: Q.name, units: k - 1 || 1, extra: 0 },
              ],
              total: T,
            },
          ];
        } else if (kind === 'somme-ecart') {
          const u = rand(min, Math.floor(max / 3));
          const e = rand(Math.max(2, min), Math.max(2, max - 2 * u));
          const T = 2 * u + e;
          if (T > max || u === e) continue;
          facts = [
            `${P.name} et ${Q.name} ont ${X(T)} ${low(both(P, Q))}.`,
            `${Q.name} a ${X(e)} de plus ${que(P.name)}.`,
          ];
          const askP = rand(0, 1) === 1;
          question = `${combien} ${(askP ? P : Q).name} a-t-${(askP ? P : Q).pr}\u00a0?`;
          answer = askP ? u : u + e;
          unitV = u;
          right = {
            kind: 'rows',
            rows: [
              { name: P.name, units: 1, extra: 0 },
              { name: Q.name, units: 1, extra: e },
            ],
            total: T,
          };
          wrong = [
            {
              kind: 'rows',
              rows: [
                { name: P.name, units: 1, extra: e },
                { name: Q.name, units: 1, extra: 0 },
              ],
              total: T,
            },
            {
              kind: 'rows',
              rows: [
                { name: P.name, units: 1, extra: 0 },
                { name: Q.name, units: 1, extra: 0 },
              ],
              total: T,
            },
          ];
        } else {
          const b = randItem([3, 4, 5, 6, 8, 10]);
          const a = rand(1, b - 1);
          const u = rand(min, Math.floor(max / b));
          if (u < 2) continue;
          const V = (b - a) * u;
          const ch = c.loss;
          const whose = c.money ? 'de son argent' : `de ses ${c.p}`;
          facts = [`${P.name} a ${ch.pp} les ${S(`${a}/${b}`)} ${whose}${ch.to || ''}.`, `Il lui reste ${X(V)}.`];
          question = `${combien} ${P.name} avait-${P.pr} au début\u00a0?`;
          answer = b * u;
          unitV = u;
          const markLabel = ch.pp;
          right = { kind: 'frac', parts: b, marked: a, markLabel, known: 'rest', value: V };
          wrong = [
            { kind: 'frac', parts: b, marked: a, markLabel, known: 'marked', value: V },
            { kind: 'frac', parts: a + b, marked: a, markLabel, known: 'rest', value: V },
          ];
        }
        wrong = wrong.filter((w) => !sameSchema(w, right) && Number.isFinite(unitValue(w)) && unitValue(w) > 0);
        if (wrong.length < 2 || answer < 2) continue;
        const unit = unitOf(c);
        const choices = shuffle([right, ...wrong]);
        const st = story(facts, question);
        return {
          type: 'story-steps',
          title: 'Les barres et les cases',
          ss: {
            stages: [
              {
                html: st,
                ask: {
                  kind: 'choice',
                  pictures: true,
                  text: 'Quel schéma raconte cette histoire\u00a0? Les cases d’une même couleur sont égales.',
                  choices: choices.map((sc) => unitBarsSvg(sc, unit)),
                  answer: choices.indexOf(right),
                  done: 'Le bon schéma.',
                },
              },
              {
                html: st + `<div class="not-prose flex justify-center">${unitBarsSvg(right, unit)}</div>`,
                ask: {
                  kind: 'number',
                  text: 'Combien vaut une case\u00a0?',
                  answer: String(unitV),
                  unit,
                  done: `Une case\u00a0: {}\u00a0${unit}`,
                },
              },
              {
                html: st + `<div class="not-prose flex justify-center">${unitBarsSvg(right, unit)}</div>`,
                ask: { kind: 'number', text: 'Maintenant, réponds à la question.', answer: String(answer), unit },
              },
            ],
          },
        };
      }
      throw new Error('barresUnites: no numbers');
    },
  };

  // ── decoupeProbleme ──────────────────────────────────────────────────────
  // the facts step 1 needs, per structure (the others are for step 2)
  const STEP1 = {
    'deux-changements': [0, 1],
    'acheter-retirer': (c) => (c.money ? [1, 2] : [0, 1]),
    'valeur-unitaire': [0],
  };

  generators.decoupeProbleme = {
    // decoupeProbleme (CE2–CM2): a two-step problem; « Étape 1 : <the first question> — touche les phrases
    // qui servent pour y répondre » (multi: only some of the facts), then step 1, then the answer
    // (story-steps). params: structures (among deux-changements, acheter-retirer, valeur-unitaire), contexts,
    // min, max, maxGroups
    generate(params = {}) {
      const structures = [].concat(params.structures ?? Object.keys(STEP1)).filter((x) => STEP1[x]);
      if (!structures.length)
        throw new Error('decoupeProbleme: structures among deux-changements, acheter-retirer, valeur-unitaire');
      const s = E.twoStep({ ...params, structures });
      const need = typeof STEP1[s.st] === 'function' ? STEP1[s.st](s.c) : STEP1[s.st];
      const unit = unitOf(s.c);
      const st = story(s.facts, s.final.q);
      return {
        type: 'story-steps',
        title: 'Découpe le problème',
        ss: {
          stages: [
            {
              html: st,
              ask: {
                kind: 'multi',
                text: `Étape 1\u00a0: ${s.interm.q} Touche les phrases qui servent pour répondre à cette question.`,
                choices: s.facts,
                answer: need,
                hintExtra: 'Une phrase que tu as touchée ne sert pas encore pour l’étape 1.',
                hintMissing: 'Il manque une phrase pour répondre à l’étape 1.',
                done: 'Pour l’étape 1\u00a0: {}',
              },
            },
            {
              html: st,
              ask: {
                kind: 'number',
                text: `Étape 1\u00a0: ${s.interm.q}`,
                answer: String(s.interm.v),
                unit,
                done: `Étape 1\u00a0: {}\u00a0${unit}`,
              },
            },
            {
              html: st,
              ask: {
                kind: 'number',
                text: 'Étape 2\u00a0: maintenant, réponds à la question de l’histoire.',
                answer: String(s.final.v),
                unit,
              },
            },
          ],
        },
      };
    },
  };

  // ── plusieursFacons / trouveErreur ───────────────────────────────────────
  // A calculation « a op b = c » (numbers with thin spaces)
  const C = (a, op, b) => {
    const v = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
    return { a, op, b, v, text: `${nb(a)} ${op} ${nb(b)} = ${nb(v)}` };
  };
  const parseCalc = (t) => {
    const m = String(t)
      .replace(/\u00a0/g, '')
      .match(/^(\d+) ([+−×÷]) (\d+) = (\d+)$/);
    return m && { a: Number(m[1]), op: m[2], b: Number(m[3]), v: Number(m[4]) };
  };
  // Right methods and wrong ones (each a list of calculations) for a two-step story
  function methods(s) {
    const i = parseCalc(s.interm.calc);
    const f = parseCalc(s.final.calc);
    if (!i || !f) return null;
    const right = [[C(i.a, i.op, i.b), C(f.a, f.op, f.b)]];
    const wrong = [];
    const ok = (steps) => steps.every((x) => Number.isInteger(x.v) && x.v > 0);
    const flip = (op) => ({ '+': '−', '−': '+', '×': '÷', '÷': '×' })[op];
    switch (s.st) {
      case 'deux-changements': {
        // a ± t1 = b; b ± t2 = f — or the change over the two days first
        const d1 = i.op === '+' ? i.b : -i.b;
        const d2 = f.op === '+' ? f.b : -f.b;
        const net = d1 + d2;
        if (net) {
          const first =
            Math.sign(d1) === Math.sign(d2) ? C(i.b, '+', f.b) : C(Math.max(i.b, f.b), '−', Math.min(i.b, f.b));
          right.push([first, C(i.a, net > 0 ? '+' : '−', Math.abs(net))]);
        }
        const w1 = C(i.a, flip(i.op), i.b);
        wrong.push([w1, C(w1.v, flip(f.op), f.b)]);
        const sum = C(i.b, '+', f.b);
        wrong.push([sum, C(i.a, '+', sum.v)]);
        break;
      }
      case 'comparer-total': {
        // known ± g = other; known + other = total — or known + known, then ± g
        const known = i.a;
        const g = i.b;
        const dbl = C(known, '+', known);
        right.push([dbl, C(dbl.v, i.op, g)]);
        const w = C(known, flip(i.op), g);
        wrong.push([w, C(known, '+', w.v)]);
        wrong.push([C(known, i.op, g)]);
        break;
      }
      case 'fois-total': {
        if (i.op !== '×') return null;
        const known = i.a;
        const k = i.b;
        const parts = C(k, '+', 1);
        right.push([parts, C(known, '×', parts.v)]);
        const w = C(known, '+', k);
        wrong.push([w, C(known, '+', w.v)]);
        wrong.push([C(known, '×', k)]);
        break;
      }
      case 'acheter-retirer': {
        if (!s.c.money) return null;
        // g × each = cost; have − cost = rest — or take each price away, one by one
        const g = i.a;
        const each = i.b;
        const have = f.a;
        if (g <= 3) {
          const steps = [];
          let left = have;
          for (let k = 0; k < g; k++) {
            steps.push(C(left, '−', each));
            left -= each;
          }
          right.push(steps);
        }
        const w = C(g, '+', each);
        wrong.push([w, C(have, '−', w.v)]);
        wrong.push([C(have, '−', each)]);
        break;
      }
      case 'reunir-partager': {
        const [a, b] = [i.a, i.b];
        const g = f.b;
        if (a % g === 0 && b % g === 0) {
          const x = C(a, '÷', g);
          const y = C(b, '÷', g);
          right.push([x, y, C(x.v, '+', y.v)]);
        }
        const x = a % g === 0 ? C(a, '÷', g) : null;
        if (x) wrong.push([x, C(x.v, '+', b)]);
        wrong.push([C(a, '+', b)]);
        break;
      }
      default:
        return null;
    }
    const good = (list) => list.filter(ok);
    return { right: good(right), wrong: good(wrong).filter((w) => w.at(-1).v !== s.final.v) };
  }
  const methodHtml = (name, steps) =>
    `<span class="block font-bold text-primary-700 dark:text-primary-300">${name}</span>${steps.map((x) => `<span data-calc class="block">${x.text}</span>`).join('')}`;

  generators.plusieursFacons = {
    // plusieursFacons (CE2–CM2): a two-step problem and four children's worked solutions — tap every one
    // that is right (two are: the usual one and another order — the change over two days first, double
    // then add the gap, k + 1 parts, one price after the other, share each part); the wrong ones use the
    // keyword operation or stop after one step; then the answer (story-steps, multi). params: structures
    // (among deux-changements, comparer-total, fois-total, acheter-retirer (money), reunir-partager),
    // contexts, min, max, maxFactor, maxGroups
    generate(params = {}) {
      const ALL = ['deux-changements', 'comparer-total', 'fois-total', 'acheter-retirer', 'reunir-partager'];
      const structures = [].concat(params.structures ?? ALL).filter((x) => ALL.includes(x));
      for (let tries = 0; tries < 200; tries++) {
        const s = E.twoStep({ ...params, structures });
        const M = methods(s);
        if (!M || M.right.length < 2 || M.wrong.length < 2) continue;
        const kids = shuffle(PEOPLE.filter((p) => !s.people.some((q) => q.name === p.name))).slice(0, 4);
        const sols = shuffle([
          ...M.right.slice(0, 2).map((x) => ({ x, ok: true })),
          ...M.wrong.slice(0, 2).map((x) => ({ x, ok: false })),
        ]);
        const choices = sols.map((o, k) => methodHtml(kids[k].name, o.x));
        const unit = unitOf(s.c);
        const st = story(s.facts, s.final.q);
        return {
          type: 'story-steps',
          title: 'Plusieurs façons',
          ss: {
            stages: [
              {
                html: st,
                ask: {
                  kind: 'multi',
                  cols: true,
                  text: 'Touche toutes les solutions justes\u00a0: il y en a plusieurs.',
                  choices,
                  answer: sols.map((o, k) => (o.ok ? k : -1)).filter((k) => k >= 0),
                  hintExtra: 'Une solution que tu as touchée ne répond pas à la question.',
                  hintMissing: 'Il y a une autre solution juste.',
                  done: 'Deux façons justes.',
                },
              },
              {
                html: st,
                ask: {
                  kind: 'number',
                  text: 'Quelle est la réponse au problème\u00a0?',
                  answer: String(s.final.v),
                  unit,
                },
              },
            ],
          },
        };
      }
      throw new Error('plusieursFacons: no story with two methods');
    },
  };

  generators.trouveErreur = {
    // trouveErreur (CE2–CM2): a two-step problem worked out by a child (both steps with their question);
    // one step has a calculation error (±10, ±1, the next step uses the wrong result) or none — which one?
    // then the right answer (story-steps). params: none (0..1: how often nothing is wrong, default 0.25),
    // structures, contexts, number params of problemeEtapes
    generate(params = {}) {
      for (let tries = 0; tries < 200; tries++) {
        const s = E.twoStep(params);
        const i = parseCalc(s.interm.calc);
        const f = parseCalc(s.final.calc);
        if (!i || !f) continue;
        const usesFirst = f.a === i.v ? 'a' : f.b === i.v ? 'b' : null;
        if (!usesFirst) continue;
        const where = Math.random() < (params.none ?? 0.25) ? 0 : rand(1, 2);
        const err = (v) => {
          const d = randItem(v >= 20 ? [10, -10, 1, -1] : [1, -1, 2]);
          return v + d > 1 ? v + d : v + Math.abs(d);
        };
        const s1 = { ...i };
        const s2 = { ...f };
        if (where === 1) {
          s1.v = err(i.v);
          s2[usesFirst] = s1.v;
          const r = C(s2.a, s2.op, s2.b).v;
          if (!Number.isInteger(r) || r < 1) continue;
          s2.v = r;
        } else if (where === 2) s2.v = err(f.v);
        const line = (x) => `${nb(x.a)} ${x.op} ${nb(x.b)} = ${nb(x.v)}`;
        // each step on one line when it fits: its number, its question, its calculation
        const step = (k, q, calc) =>
          `<div data-step="${k}" class="flex flex-wrap items-baseline gap-x-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5"><span class="font-bold text-primary-700 dark:text-primary-300">Étape ${k}</span><span class="text-content-subtle"><span data-q>${q}</span></span><span data-calc class="font-bold">${calc}</span></div>`;
        const work = `<div data-worked class="not-prose mt-3 space-y-1.5 text-base">${step(1, s.interm.q, line(s1))}${step(2, s.final.q, line(s2))}</div>`;
        const choices = ['Erreur à l’étape 1', 'Erreur à l’étape 2', 'Pas d’erreur'];
        const kid = otherChild(s.people);
        const unit = unitOf(s.c);
        const st = story(s.facts, s.final.q);
        return {
          type: 'story-steps',
          title: 'Trouve l’erreur',
          ss: {
            stages: [
              {
                html: st + work,
                ask: {
                  kind: 'choice',
                  text: `Voici la solution ${de(kid.name)}. Vérifie chaque calcul.`,
                  cols: true,
                  choices,
                  answer: where === 0 ? 2 : where - 1,
                  done: '{}.',
                },
              },
              {
                html: st + work,
                ask: {
                  kind: 'number',
                  text: 'Quelle est la bonne réponse au problème\u00a0?',
                  answer: String(s.final.v),
                  unit,
                },
              },
            ],
          },
        };
      }
      throw new Error('trouveErreur: no story');
    },
  };

  // ── lePlan: three-step problems ──────────────────────────────────────────
  const PLANS = ['achats', 'chaine', 'paquets'];
  // v made with one operation from the numbers known (or the sum of three: « en tout »)
  const reach = (v, pool) => {
    const ops = [(x, y) => x + y, (x, y) => x - y, (x, y) => x * y, (x, y) => x / y];
    if (pool.some((x) => pool.some((y) => ops.some((f) => f(x, y) === v)))) return true;
    for (let i = 0; i < pool.length; i++)
      for (let j = i + 1; j < pool.length; j++)
        for (let k = j + 1; k < pool.length; k++) if (pool[i] + pool[j] + pool[k] === v) return true;
    return false;
  };
  // the steps can be done in their order only: any other order meets a step it cannot reach yet
  const onlyOrder = (nums, vals) => {
    const works = (order) => {
      const pool = nums.slice();
      for (const i of order) {
        if (!reach(vals[i], pool)) return false;
        pool.push(vals[i]);
      }
      return true;
    };
    const perms = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ];
    return works(perms[0]) && perms.slice(1).every((p) => !works(p));
  };
  function drawThree(params) {
    const plans = [].concat(params.plans ?? PLANS);
    for (const p of plans) if (!PLANS.includes(p)) throw new Error(`lePlan: unknown plan ${p}`);
    const names = [].concat(params.contexts ?? Object.keys(CONTEXTS));
    for (let tries = 0; tries < 400; tries++) {
      const plan = randItem(plans);
      const ok = names.filter((k) =>
        plan === 'achats' ? CONTEXTS[k].money : plan === 'paquets' ? CONTEXTS[k].box : true
      );
      if (!ok.length) continue;
      const c = CONTEXTS[randItem(ok)];
      const max = Math.min(params.max ?? 100, c.cap);
      const min = Math.min(params.min ?? 2, Math.floor(max / 8));
      const P = randItem(PEOPLE);
      const n = P.name;
      const X = (v) => S(qty(c, v));
      const combien = combienOf(c);
      if (plan === 'achats') {
        const [it1, it2] = shuffle(c.items.slice()).slice(0, 2);
        const g = rand(2, Math.min(params.maxGroups ?? 6, 6));
        const each = rand(2, Math.min(20, Math.floor(max / (2 * g))));
        const q = rand(2, Math.min(30, Math.floor(max / 3)));
        const cost = g * each;
        const spent = cost + q;
        const rest = rand(min, Math.max(min, max - spent));
        const have = spent + rest;
        const vals = [cost, spent, rest, have, each, q];
        if (have > max || new Set([cost, spent, rest]).size < 3 || vals.includes(g)) continue;
        if ([have - cost + q, (have - g) * each + q].includes(rest)) continue;
        const chacun = it1[2] === 'Une' ? 'chacune' : 'chacun';
        return {
          plan,
          c,
          people: [P],
          facts: [
            `${n} a ${X(have)}.`,
            `${cap(P.pr)} achète ${S(`${g} ${it1[1]}`)} à ${X(each)} ${chacun} et ${it2[2].toLowerCase()} ${it2[0]} à ${X(q)}.`,
          ],
          steps: [
            { q: `Combien coûtent les ${g} ${it1[1]}\u00a0?`, v: cost },
            { q: `Combien ${n} dépense-t-${P.pr} en tout\u00a0?`, v: spent },
            { q: `Combien d’euros reste-t-il à ${n}\u00a0?`, v: rest },
          ],
          expr: {
            right: `${nb(have)} − (${g} × ${nb(each)} + ${nb(q)})`,
            wrong: [`${nb(have)} − ${g} × ${nb(each)} + ${nb(q)}`, `(${nb(have)} − ${g}) × ${nb(each)} + ${nb(q)}`],
          },
        };
      }
      if (plan === 'chaine') {
        let Q;
        do Q = randItem(PEOPLE);
        while (Q.name === n);
        let Z;
        do Z = randItem(PEOPLE);
        while (Z.name === n || Z.name === Q.name);
        const k = rand(2, params.maxFactor ?? 4);
        const a = rand(min, Math.floor(max / 4));
        const gap = rand(2, Math.max(2, Math.floor(max / 6)));
        const b = a + gap;
        const z = k * b;
        const total = a + b + z;
        if (total > 3 * max || z > max || new Set([a, gap, b, z, total, k]).size < 6) continue;
        if ([2 * a + 2 * gap + k * a, (2 * a + gap) * k].includes(total)) continue;
        const all3 = [P, Q, Z].every((p) => p.g === 'f') ? 'elles' : 'ils';
        return {
          plan,
          c,
          people: [P, Q, Z],
          facts: [
            `${n} a ${X(a)}.`,
            `${Q.name} a ${X(gap)} de plus ${que(n)}.`,
            `${Z.name} a ${S(`${k} fois`)} plus ${massOf(c)} ${que(Q.name)}.`,
          ],
          steps: [
            { q: `${combien} ${Q.name} a-t-${Q.pr}\u00a0?`, v: b },
            { q: `${combien} ${Z.name} a-t-${Z.pr}\u00a0?`, v: z },
            { q: `${combien} ${n}, ${Q.name} et ${Z.name} ont-${all3} en tout\u00a0?`, v: total },
          ],
          expr: {
            right: `${nb(a)} + (${nb(a)} + ${nb(gap)}) + ${k} × (${nb(a)} + ${nb(gap)})`,
            wrong: [
              `${nb(a)} + ${nb(a)} + ${nb(gap)} + ${k} × ${nb(a)} + ${nb(gap)}`,
              `(${nb(a)} + ${nb(a)} + ${nb(gap)}) × ${k}`,
            ],
          },
        };
      }
      // paquets: buy boxes, lose some, share the rest
      const g = rand(2, Math.min(params.maxGroups ?? 8, 8));
      const each = rand(Math.max(2, min), Math.floor(max / g));
      const bought = g * each;
      const h = rand(2, 6);
      const share = rand(2, Math.floor((bought - 2) / h));
      const rest = h * share;
      const t = bought - rest;
      if (t < 2 || new Set([bought, rest, share, t, each, g, h]).size < 7) continue;
      if ([bought - t / h, (bought + t) / h].includes(share)) continue;
      return {
        plan,
        c,
        people: [P],
        facts: [
          `${n} achète ${S(`${g} ${c.box.p}`)} ${de(c.p)}.`,
          `Dans chaque ${c.box.s}, il y a ${X(each)}.`,
          `${c.loss.when}, ${P.pr} ${c.loss.pres} ${X(t)}${c.loss.to || ''}.`,
          `${cap(P.pr)} partage équitablement ce qui reste entre ${S(`${h} amis`)}.`,
        ],
        steps: [
          { q: `${combien} ${n} a-t-${P.pr} ${agree('acheté', c)}\u00a0?`, v: bought },
          { q: `${combien} reste-t-il à ${n}\u00a0?`, v: rest },
          { q: `${combien} chaque ami reçoit-il\u00a0?`, v: share },
        ],
        expr: {
          right: `(${g} × ${nb(each)} − ${nb(t)}) ÷ ${h}`,
          wrong: [`${g} × ${nb(each)} − ${nb(t)} ÷ ${h}`, `(${g} × ${nb(each)} + ${nb(t)}) ÷ ${h}`],
        },
      };
    }
    throw new Error('lePlan: no numbers');
  }

  function threeStep(params) {
    for (let k = 0; k < 200; k++) {
      const s = drawThree(params);
      const nums = s.facts.flatMap((f) => numsOf(f));
      if (
        onlyOrder(
          nums,
          s.steps.map((x) => x.v)
        )
      )
        return s;
    }
    throw new Error('lePlan: no plan with one order only');
  }

  generators.lePlan = {
    // lePlan (CM1–CM2): a three-step problem — achats (money: so many things at a price and one more, what
    // is left), chaine (Tom has 5 more than Léa, Zoé 3 times as many as Tom: all together), paquets (boxes
    // bought, some lost, the rest shared). First put its three questions in the order they can be answered
    // (order), then each step; `expression: true` (CM2) then asks for the one-line calculation with
    // parentheses (story-steps), `expression: 'build'` has it written with pills (calculEnLigne's). params: plans, expression, contexts, min, max, maxFactor, maxGroups
    generate(params = {}) {
      // build: a plan whose one-line calculation has a pair of brackets at most (few enough pills to tap)
      let s = threeStep(params);
      let built = null;
      for (let k = 0; params.expression === 'build' && !built && k < 100; k++) {
        if (k) s = threeStep(params);
        if ((s.expr.right.match(/\(/g) || []).length > 1) continue;
        const ask = exprAsk(exprPills(s.expr.right), s.steps[2].v);
        if (ask.pills.length <= 10 && ask.answers.length && ask.answers.length <= 24)
          built = { ...ask, text: 'Maintenant, écris tout le calcul en une seule ligne.' };
      }
      if (params.expression === 'build' && !built) throw new Error('lePlan: no plan to write in one line');
      const unit = unitOf(s.c);
      const final = s.steps[2].q;
      const st = story(s.facts, final);
      let order = shuffle([0, 1, 2]);
      if (order.every((x, i) => x === i)) order = [2, 0, 1];
      const stages = [
        {
          html: st,
          ask: {
            kind: 'order',
            text: 'Fais le plan\u00a0: touche les questions dans l’ordre où l’on peut y répondre.',
            choices: order.map((i) => s.steps[i].q),
            answer: [0, 1, 2].map((i) => order.indexOf(i)),
            hint: 'Commence par une question à laquelle on peut répondre avec les nombres de l’histoire.',
            done: 'Le plan est prêt.',
          },
        },
        ...s.steps.map((x, k) => ({
          html: st,
          ask: {
            kind: 'number',
            text: `Étape ${k + 1}\u00a0: ${x.q}`,
            answer: String(x.v),
            unit,
            done: `Étape ${k + 1}\u00a0: {}\u00a0${unit}`,
          },
        })),
      ];
      if (built) {
        stages.push({ html: st, ask: built });
      } else if (params.expression) {
        const choices = shuffle([s.expr.right, ...s.expr.wrong]);
        stages.push({
          html: st,
          ask: {
            kind: 'choice',
            text: 'Quel calcul en une seule ligne donne la réponse\u00a0? Attention aux parenthèses.',
            cols: true,
            choices,
            answer: choices.indexOf(s.expr.right),
            done: 'En une ligne\u00a0: {}',
          },
        });
      }
      // the four lines found so far on one or two rows: the line to write stays on screen
      return { type: 'story-steps', title: 'Le plan', ss: { stages, ...(built && { compactDone: true }) } };
    },
  };

  // ── inventeQuestion ──────────────────────────────────────────────────────
  generators.inventeQuestion = {
    // inventeQuestion (CE2–CM2): the facts of a two-step story and a child's calculation (« 24 − 9 ») —
    // which question does it answer? (the first step's question; the others: the story's question, one the
    // story already answers), then the story's question (story-steps). params: structures, contexts, number
    // params of problemeEtapes
    generate(params = {}) {
      for (let tries = 0; tries < 100; tries++) {
        const s = E.twoStep(params);
        const i = parseCalc(s.interm.calc);
        if (!i) continue;
        const kid = otherChild(s.people);
        const shown = `${nb(i.a)} ${i.op} ${nb(i.b)}`;
        const choices = shuffle([s.interm.q, s.final.q, s.given.q]);
        const facts = `<p>${s.facts.join(' ')}</p>`;
        const unit = unitOf(s.c);
        return {
          type: 'story-steps',
          title: 'Quelle question\u00a0?',
          ss: {
            stages: [
              {
                html: `${facts}<p>${kid.name} écrit ce calcul\u00a0: <strong>${shown}</strong></p>`,
                ask: {
                  kind: 'choice',
                  text: `À quelle question répond le calcul de ${kid.name}\u00a0?`,
                  choices,
                  answer: choices.indexOf(s.interm.q),
                  done: `${shown}\u00a0: {}`,
                },
              },
              {
                html: `${facts}<p>${s.final.q}</p>`,
                ask: {
                  kind: 'number',
                  text: 'Et maintenant, réponds à cette question.',
                  answer: String(s.final.v),
                  unit,
                },
              },
            ],
          },
        };
      }
      throw new Error('inventeQuestion: no story');
    },
  };

  // ── histoireQuiChange ────────────────────────────────────────────────────
  const FAMILLES = ['changement', 'comparaison', 'fois', 'groupes'];
  generators.histoireQuiChange = {
    // histoireQuiChange (CE2–CM2): one story told three times with the same numbers, the unknown moving —
    // changement: the end, the start, the change (A2.1 / A2.4 / A2.3, or with a loss); comparaison: the
    // compared child, the other one, the gap (A3.2 / A3.3 / A3.1); fois: M2.1 / M2.3 / M2.2; groupes: the
    // total, the number of boxes, a share (M1.1 / M1.3 / M1.2). First calculate, then for each new version
    // pick the calculation (story-steps). params: familles, contexts, min, max, maxFactor, maxGroups
    generate(params = {}) {
      const fams = [].concat(params.familles ?? FAMILLES);
      for (const f of fams) if (!FAMILLES.includes(f)) throw new Error(`histoireQuiChange: unknown famille ${f}`);
      for (let tries = 0; tries < 300; tries++) {
        const fam = randItem(fams);
        const names = []
          .concat(params.contexts ?? Object.keys(CONTEXTS))
          .filter((k) => fam !== 'groupes' || CONTEXTS[k].box);
        if (!names.length) continue;
        const c = CONTEXTS[randItem(names)];
        const max = Math.min(params.max ?? 100, c.cap);
        const min = Math.min(params.min ?? 2, Math.floor(max / 8));
        const P = randItem(PEOPLE);
        let Q;
        do Q = randItem(PEOPLE);
        while (Q.name === P.name);
        const n = P.name;
        const m = Q.name;
        const X = (v) => S(qty(c, v));
        const combien = combienOf(c);
        let versions; // [{ facts, q, v, calc: right, others }]
        if (fam === 'changement') {
          const up = rand(0, 1) === 1;
          const ch = up ? c.gain : c.loss;
          const a = rand(up ? min : 2 * min, max - (up ? min : 0));
          const t = up ? rand(min, max - a) : rand(min, a - min);
          const e = up ? a + t : a - t;
          if (new Set([a, t, e]).size < 3 || e < 2 || e > max) continue;
          const [hi, lo] = [Math.max(a, e), Math.min(a, e)];
          versions = [
            {
              facts: [`${n} a ${X(a)}.`, `${ch.when}, ${P.pr} ${ch.pres} ${X(t)}${ch.to || ''}.`],
              q: `${combien} a-t-${P.pr} maintenant\u00a0?`,
              v: e,
            },
            {
              facts: [`${ch.when}, ${n} ${ch.pres} ${X(t)}${ch.to || ''}.`, `Maintenant, ${P.pr} a ${X(e)}.`],
              q: `${combien} avait-${P.pr} avant\u00a0?`,
              v: a,
              right: up ? `${nb(e)} − ${nb(t)}` : `${nb(e)} + ${nb(t)}`,
              others: [up ? `${nb(e)} + ${nb(t)}` : `${nb(e)} − ${nb(t)}`],
            },
            {
              facts: [`${c.t0 || 'Ce matin'}, ${n} avait ${X(a)}.`, `${c.t1 || 'Ce soir'}, ${P.pr} a ${X(e)}.`],
              q: `${combien} a-t-${P.pr} ${agree(ch.pp, c)} ${c.during || 'dans la journée'}\u00a0?`,
              v: t,
              right: `${nb(hi)} − ${nb(lo)}`,
              others: [`${nb(a)} + ${nb(e)}`],
            },
          ];
        } else if (fam === 'comparaison') {
          const big = rand(2 * min, max);
          const small = rand(min, big - min);
          const gap = big - small;
          if (new Set([big, small, gap]).size < 3 || gap < 2) continue;
          versions = [
            {
              facts: [`${n} a ${X(small)}.`, `${m} a ${X(gap)} de plus ${que(n)}.`],
              q: `${combien} ${m} a-t-${Q.pr}\u00a0?`,
              v: big,
            },
            {
              facts: [`${m} a ${X(big)}.`, `${cap(Q.pr)} a ${X(gap)} de plus ${que(n)}.`],
              q: `${combien} ${n} a-t-${P.pr}\u00a0?`,
              v: small,
              right: `${nb(big)} − ${nb(gap)}`,
              others: [`${nb(big)} + ${nb(gap)}`],
            },
            {
              facts: [`${n} a ${X(small)}.`, `${m} a ${X(big)}.`],
              q: `${combien} ${m} a-t-${Q.pr} de plus ${que(n)}\u00a0?`,
              v: gap,
              right: `${nb(big)} − ${nb(small)}`,
              others: [`${nb(big)} + ${nb(small)}`],
            },
          ];
        } else if (fam === 'fois') {
          const k = rand(2, params.maxFactor ?? 5);
          const small = rand(min, Math.floor(max / k));
          const big = k * small;
          if (small < 2 || new Set([k, small, big]).size < 3) continue;
          const mass = massOf(c);
          versions = [
            {
              facts: [`${n} a ${X(small)}.`, `${m} a ${S(`${k} fois`)} plus ${mass} ${que(n)}.`],
              q: `${combien} ${m} a-t-${Q.pr}\u00a0?`,
              v: big,
            },
            {
              facts: [`${m} a ${X(big)}.`, `${cap(Q.pr)} a ${S(`${k} fois`)} plus ${mass} ${que(n)}.`],
              q: `${combien} ${n} a-t-${P.pr}\u00a0?`,
              v: small,
              right: `${nb(big)} ÷ ${k}`,
              others: [`${nb(big)} × ${k}`, `${nb(big)} − ${k}`],
            },
            {
              facts: [`${n} a ${X(small)}.`, `${m} a ${X(big)}.`],
              q: `Combien de fois plus ${mass} ${m} a-t-${Q.pr} ${que(n)}\u00a0?`,
              v: k,
              right: `${nb(big)} ÷ ${nb(small)}`,
              others: [`${nb(big)} − ${nb(small)}`, `${nb(big)} × ${nb(small)}`],
            },
          ];
        } else {
          const g = rand(2, Math.min(params.maxGroups ?? 10, 10));
          const each = rand(Math.max(2, min), Math.floor(max / g));
          const t = g * each;
          if (new Set([g, each, t]).size < 3) continue;
          const b = c.box;
          versions = [
            {
              facts: [`${n} achète ${S(`${g} ${b.p}`)} ${de(c.p)}.`, `Dans chaque ${b.s}, il y a ${X(each)}.`],
              q: `${combien} cela fait-il en tout\u00a0?`,
              v: t,
            },
            {
              facts: [
                `${n} range ${X(t)} dans des ${b.p} de ${S(nb(each))}.`,
                `${b.f ? 'Toutes' : 'Tous'} les ${b.p} sont ${b.f ? 'pleines' : 'pleins'}.`,
              ],
              q: `Combien ${de(b.p)} remplit-${P.pr}\u00a0?`,
              v: g,
              right: `${nb(t)} ÷ ${nb(each)}`,
              others: [`${nb(t)} × ${nb(each)}`, `${nb(t)} − ${nb(each)}`],
            },
            {
              facts: [`${n} partage équitablement ${X(t)} entre ${S(`${g} amis`)}.`],
              q: `${combien} chaque ami reçoit-il\u00a0?`,
              v: each,
              right: `${nb(t)} ÷ ${g}`,
              others: [`${nb(t)} × ${g}`, `${nb(t)} − ${g}`],
            },
          ];
        }
        const unit = unitOf(c);
        const [v1, ...rest] = versions;
        const stages = [
          {
            html: story(v1.facts, v1.q),
            ask: {
              kind: 'number',
              text: 'Réponds à la question.',
              answer: String(v1.v),
              unit,
              done: `Histoire 1\u00a0: {}\u00a0${unit}`,
            },
          },
          ...rest.map((x, k) => {
            const choices = shuffle([x.right, ...x.others]);
            return {
              html: story(x.facts, x.q),
              ask: {
                kind: 'choice',
                text: `Histoire ${k + 2}\u00a0: les mêmes nombres, mais on ne cherche plus la même chose. Quel calcul faut-il faire\u00a0?`,
                choices,
                answer: choices.indexOf(x.right),
                done: `Histoire ${k + 2}\u00a0: {} = ${nb(x.v)}`,
              },
            };
          }),
        ];
        return { type: 'story-steps', title: 'Une histoire qui change', ss: { stages } };
      }
      throw new Error('histoireQuiChange: no numbers');
    },
  };

  // the unit-bar drawing and its value, for the oracle's tests
  // ── Good and weak solvers (Hegarty, Mayer & Monk 1995; Lewis 1989; van der Schoot et al. 2009) ──────
  // A story with its question first (Thevenot et al.: the pupil knows what to look for while reading)
  const tell = (facts, q, first) =>
    first ? `<p class="font-semibold">${q}</p><p>${facts.join(' ')}</p>` : story(facts, q);
  // « 12 billes » kept for the comparison sentences said from memory
  const say = (c, a, k, d, b) => `${a} a ${S(qty(c, k))} de ${d} ${que(b)}.`;
  const COMPARE = ['A3.2', 'A3.3'];
  const FOIS = ['M2.1', 'M2.3'];
  const HIDDEN =
    '<p class="text-center text-4xl" aria-hidden="true">🙈</p><p class="text-center">L’histoire est cachée : réponds de mémoire.</p>';

  // Lewis's number line: the known child in the middle, the other one to the right (more) or the left
  // (less), the gap on the arc; numbers grow to the right. data-line keeps who stands where for the oracle
  function lineSvg(known, other, right, gap) {
    const x0 = 130;
    const x1 = right ? 220 : 40;
    const [lo, hi] = [Math.min(x0, x1), Math.max(x0, x1)];
    const T = (x, y, t, extra = '') =>
      `<text x="${x}" y="${y}" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor"${extra}>${t}</text>`;
    const tick = (x) => `<line x1="${x}" y1="49" x2="${x}" y2="63" stroke="currentColor" stroke-width="2"/>`;
    return (
      `<svg viewBox="0 0 260 82" width="260" class="max-w-full h-auto" role="img" aria-label="${other.name} à ${right ? 'droite' : 'gauche'} de ${known.name}" data-line='${JSON.stringify({ known: known.name, other: other.name, right })}'>` +
      `<line x1="8" y1="56" x2="248" y2="56" stroke="currentColor" stroke-width="2"/><path d="M248 51 L257 56 L248 61 Z" fill="currentColor"/>` +
      tick(x0) +
      tick(x1) +
      `<path d="M${lo} 47 Q ${(lo + hi) / 2} 22 ${hi} 47" fill="none" stroke="var(--a, #f59e0b)" stroke-width="2.5"/>` +
      T((lo + hi) / 2, 28, nb(gap), ' fill-opacity="0.9"') +
      T(x0, 14, known.name) +
      T(x1, 14, other.name) +
      T(x0, 78, nb(known.v)) +
      T(x1, 78, '?') +
      `</svg>`
    );
  }

  // motsQuiTrompent (CE2–CM2): a comparison whose word may point to the wrong operation (« de moins » that
  // asks an addition: A3.3). Who has more, Lewis's number line (the other child to the right or the left of
  // the one we know), the calculation, then the answer — a key-word answer gets its hint (story-steps).
  // « Fois plus / fois moins » (M2.1 consistent, M2.3 inconsistent: « Il a 3 fois moins de billes
  // qu’Emma » asks a multiplication): bars instead of the line — the other child's bar k parts long and the
  // known one 1 part, or the other way round — then × or ÷ (both whole: the known number is a multiple of k).
  // params: classes (A3.2 consistent, A3.3 inconsistent; both by default; or M2.1 / M2.3), compare (plus /
  // moins: the marked « moins » is the hard one), questionFirst, number params of histoireProbleme
  // Unit bars: the known child's bar and the other one, in parts (data-bars for the oracle)
  function foisBarsSvg(known, other, knownParts, otherParts) {
    const parts = Math.max(knownParts, otherParts);
    const u = Math.min(36, Math.floor(190 / parts));
    const x0 = 66;
    const T = (x, y, t, anchor = 'start') =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="13" font-weight="700" fill="currentColor">${t}</text>`;
    const bar = (y, n, fill) =>
      [...Array(n).keys()]
        .map(
          (i) =>
            `<rect x="${x0 + i * u}" y="${y}" width="${u}" height="20" fill="${fill}" stroke="currentColor" stroke-width="1.5"/>`
        )
        .join('');
    const w = x0 + parts * u + 44;
    return (
      `<svg viewBox="0 0 ${w} 62" width="${w}" class="max-w-full h-auto" role="img" aria-label="${known.name} : ${knownParts} part${knownParts > 1 ? 's' : ''}, ${other.name} : ${otherParts} part${otherParts > 1 ? 's' : ''}" data-bars='${JSON.stringify({ known: known.name, other: other.name, knownParts, otherParts })}'>` +
      T(0, 20, known.name) +
      bar(5, knownParts, 'var(--a-soft, #e0f2fe)') +
      T(x0 + knownParts * u + 6, 20, nb(known.v)) +
      T(0, 52, other.name) +
      bar(37, otherParts, 'var(--b-soft, #fef3c7)') +
      T(x0 + otherParts * u + 6, 52, '?') +
      `</svg>`
    );
  }
  generators.motsQuiTrompent = {
    generate(params = {}) {
      const classes = pickClasses(params, params.classes ? [...COMPARE, ...FOIS] : COMPARE, 'motsQuiTrompent');
      for (let tries = 0; tries < 300; tries++) {
        const s = E.situation({ ...params, classes });
        const c = CONTEXTS[s.ctx];
        const [P, Q] = s.people;
        const [known, gap] = numsOf(s.facts.join(' '));
        const fois = FOIS.includes(s.cls);
        // both calculations whole: the pupil must choose
        if (fois ? known % gap || known / gap < 2 : known === gap || known - gap <= 0) continue;
        const right = s.answer > known;
        const html = tell(s.facts, s.question, params.questionFirst);
        const names = shuffle([P.name, Q.name]);
        const lines = shuffle([true, false]);
        const [plus, minus] = fois ? ['×', '÷'] : ['+', '−'];
        const calcs = shuffle([`${nb(known)} ${plus} ${nb(gap)}`, `${nb(known)} ${minus} ${nb(gap)}`]);
        const good = `${nb(known)} ${right ? plus : minus} ${nb(gap)}`;
        const K = { name: P.name, v: known };
        const picture = (more) => (fois ? foisBarsSvg(K, Q, more ? 1 : gap, more ? gap : 1) : lineSvg(K, Q, more, gap));
        const [moreName, lessName] = right ? [Q.name, P.name] : [P.name, Q.name];
        return {
          type: 'story-steps',
          title: 'Attention aux mots qui trompent',
          ss: {
            stages: [
              {
                html,
                ask: {
                  kind: 'choice',
                  text: `Ne calcule pas encore. Qui a le plus ${massOf(c)}\u00a0?`,
                  choices: names,
                  answer: names.indexOf(s.more),
                  cols: true,
                  done: '{} en a le plus.',
                },
              },
              {
                html,
                ask: {
                  kind: 'choice',
                  pictures: true,
                  text: fois
                    ? 'Quel dessin montre l’histoire\u00a0?'
                    : `Sur la droite, les nombres grandissent vers la droite. Où se place ${Q.name}\u00a0?`,
                  choices: lines.map(picture),
                  answer: lines.indexOf(right),
                  done: fois
                    ? `${moreName}\u00a0: ${gap} parts, ${lessName}\u00a0: 1 part.`
                    : `${Q.name} est à ${right ? 'droite' : 'gauche'} ${de(P.name)}.`,
                },
              },
              {
                html: html + `<div class="not-prose flex justify-center">${picture(right)}</div>`,
                ask: {
                  kind: 'choice',
                  text: `Quel calcul trouve ce ${que(Q.name)} a\u00a0?`,
                  choices: calcs,
                  answer: calcs.indexOf(good),
                  cols: true,
                  done: 'Le calcul : {}',
                },
              },
              {
                html,
                ask: {
                  kind: 'number',
                  text: 'Calcule et réponds à la question.',
                  answer: String(s.answer),
                  unit: unitOf(c),
                  ...(s.traps.length && { traps: s.traps }),
                },
              },
            ],
          },
        };
      }
      throw new Error('motsQuiTrompent: no story');
    },
  };

  // lisPuisCache (CE2–CM2): read the story, hide it, answer from memory — who has more / does the quantity
  // grow, which sentence means the same as the story (never its own words: the meaning is kept, not the
  // wording; Hegarty et al.'s weak solvers recall the numbers and the word but lose the relation), what is
  // asked — then the story comes back and is solved (story-steps). params: classes (among A2.1, A2.2,
  // A2.4, A3.2, A3.3), questionFirst, number params of histoireProbleme
  const CHANGES = ['A2.1', 'A2.2', 'A2.4'];
  generators.lisPuisCache = {
    generate(params = {}) {
      const classes = pickClasses(params, [...CHANGES, ...COMPARE], 'lisPuisCache');
      for (let tries = 0; tries < 200; tries++) {
        const s = E.situation({ ...params, classes });
        const c = CONTEXTS[s.ctx];
        const [P, Q] = s.people;
        const nums = numsOf(s.facts.join(' '));
        // the numbers, the answer (and for two children their total) all different: one choice per question
        const all = [...nums, s.answer, ...(COMPARE.includes(s.cls) ? [nums[0] + s.answer] : [])];
        if (new Set(all).size < all.length) continue;
        const html = tell(s.facts, s.question, params.questionFirst);
        const stages = [
          {
            html,
            ask: {
              kind: 'choice',
              text: 'Lis bien l’histoire. Quand tu l’as comprise, cache-la : tu répondras de mémoire.',
              choices: ['🙈 J’ai lu, je cache l’histoire'],
              answer: 0,
              done: 'Histoire lue.',
            },
          },
        ];
        const hidden = (text, choices, right, done, extra = {}) => {
          const sh = shuffle(choices);
          stages.push({
            html: HIDDEN,
            ask: { kind: 'choice', text, choices: sh, answer: sh.indexOf(right), done, ...extra },
          });
        };
        if (COMPARE.includes(s.cls)) {
          const rel = named(s.facts[1], P);
          const k = numsOf(rel)[0];
          const dir = / plus /.test(plain(rel)) ? 'plus' : 'moins';
          const opp = dir === 'plus' ? 'moins' : 'plus';
          const [who, of] = s.cls === 'A3.2' ? [Q.name, P.name] : [P.name, Q.name];
          hidden(`Qui a le plus ${massOf(c)}\u00a0?`, [P.name, Q.name], s.more, '{} en a le plus.', { cols: true });
          const same = say(c, of, k, opp, who);
          hidden(
            'Quelle phrase dit la même chose que l’histoire\u00a0?',
            [same, say(c, who, k, opp, of), say(c, of, k, dir, who)],
            same,
            '{}'
          );
          const asked = `Combien ${Q.name} a ${c.money ? 'd’argent' : `${de(c.p)}`}.`;
          hidden(
            'Que cherche-t-on\u00a0?',
            [
              asked,
              `Combien ${P.name} a ${c.money ? 'd’argent' : `${de(c.p)}`}.`,
              `Combien ${they(P, Q)} ont ${both(P, Q).toLowerCase()}.`,
            ],
            asked,
            'On cherche : {}'
          );
        } else {
          const up = s.cls === 'A2.1' || (s.cls === 'A2.4' && s.sign === '+');
          const ch = up ? c.gain : c.loss;
          const t = s.cls === 'A2.4' ? nums[0] : nums[1];
          const more = `${cap(P.pr)} en a plus qu’au début.`;
          const less = `${cap(P.pr)} en a moins qu’au début.`;
          hidden(
            `À la fin de l’histoire, est-ce que ${P.name} en a plus ou moins qu’au début\u00a0?`,
            [more, less],
            up ? more : less,
            '{}'
          );
          const said = `${P.name} a ${ch.pp} ${S(qty(c, t))}.`;
          const other = `${P.name} a ${(up ? c.loss : c.gain).pp} ${S(qty(c, t))}.`;
          hidden('Que s’est-il passé dans l’histoire\u00a0?', [said, other], said, '{}');
          const asks = {
            start: `Ce ${que(P.name)} avait au début.`,
            end: `Ce ${que(P.name)} a à la fin.`,
            change: `Ce ${que(P.name)} a ${ch.pp}.`,
          };
          hidden(
            'Que cherche-t-on\u00a0?',
            Object.values(asks),
            s.cls === 'A2.4' ? asks.start : asks.end,
            'On cherche : {}'
          );
        }
        stages.push({
          html,
          ask: {
            kind: 'number',
            text: 'Voici l’histoire. Réponds à la question.',
            answer: String(s.answer),
            unit: unitOf(c),
            ...(s.traps.length && { traps: s.traps }),
          },
        });
        return { type: 'story-steps', title: 'Lis, puis cache', ss: { stages } };
      }
      throw new Error('lisPuisCache: no story');
    },
  };

  // aQuoiSertCeNombre (CE2–CM2): each number of the story — what does it count (« les billes de Léa »,
  // « la différence entre Léa et Tom », « ce que Tom a perdu »…)? then what is looked for, then the answer
  // (story-steps). The eyes go from the numbers to who and what (Hegarty et al.: good solvers reread the
  // names, weak ones the numbers). params: classes (among A1.2, A2.1, A2.2, A2.3, A2.4, A3.1, A3.2, A3.3),
  // questionFirst, number params of histoireProbleme
  const ROLE_CLASSES = ['A1.2', 'A2.1', 'A2.2', 'A2.3', 'A2.4', 'A3.1', 'A3.2', 'A3.3'];
  generators.aQuoiSertCeNombre = {
    generate(params = {}) {
      const classes = pickClasses(params, ROLE_CLASSES, 'aQuoiSertCeNombre');
      for (let tries = 0; tries < 300; tries++) {
        const s = E.situation({ ...params, classes });
        const c = CONTEXTS[s.ctx];
        const change = s.cls.startsWith('A2');
        if (!change && s.people.length < 2) continue; // A1.2 between two children
        const [P, Q] = s.people;
        const own = (X) => (c.money ? `L’argent ${de(X.name)}` : `Les ${c.p} ${de(X.name)}`);
        const nums = numsOf(s.facts.join(' '));
        let roles; // label → value
        if (change) {
          const K = known(s);
          const up = s.cls === 'A2.3' ? s.sign === '+' : K.up;
          const [start, t, end] = s.cls === 'A2.3' ? [nums[0], s.answer, nums[1]] : [K.start, K.t, K.end];
          roles = {
            [`Ce ${que(P.name)} avait au début`]: start,
            [`Ce ${que(P.name)} a ${(up ? c.gain : c.loss).pp}`]: t,
            [`Ce ${que(P.name)} a à la fin`]: end,
          };
        } else {
          const K = known(s);
          const [a, b] = [K.have[P.name], K.have[Q.name]];
          roles = { [own(P)]: a, [own(Q)]: b };
          if (s.cls === 'A1.2') roles[`Ce ${que(P.name)} et ${Q.name} ont ${both(P, Q).toLowerCase()}`] = a + b;
          else roles[`La différence entre ${P.name} et ${Q.name}`] = Math.abs(a - b);
        }
        const vals = Object.values(roles);
        if (new Set(vals).size < vals.length || vals.some((v) => !(v > 0))) continue;
        const labels = Object.keys(roles);
        const html = tell(s.facts, s.question, params.questionFirst);
        const stages = nums.map((v) => {
          const ch = shuffle(labels);
          return {
            html,
            ask: {
              kind: 'choice',
              text: `Dans l’histoire, que compte le nombre ${S(nb(v))}\u00a0?`,
              choices: ch,
              answer: ch.findIndex((l) => roles[l] === v),
              done: `${S(nb(v))} : {}`,
            },
          };
        });
        const ch = shuffle(labels);
        stages.push({
          html,
          ask: {
            kind: 'choice',
            text: 'Et la question, que cherche-t-elle\u00a0?',
            choices: ch,
            answer: ch.findIndex((l) => roles[l] === s.answer),
            done: '? : {}',
          },
        });
        stages.push({
          html,
          ask: {
            kind: 'number',
            text: 'Calcule et réponds à la question.',
            answer: String(s.answer),
            unit: unitOf(c),
            ...(s.traps.length && { traps: s.traps }),
          },
        });
        return { type: 'story-steps', title: 'À quoi sert ce nombre\u00a0?', ss: { stages } };
      }
      throw new Error('aQuoiSertCeNombre: no story');
    },
  };

  // ── histoireDuSchema ─────────────────────────────────────────────────────
  // « que Emma » → « qu’Emma » once the pills are put together (the player joins them the same way)
  const joinPills = (pills) =>
    pills
      .join(' ')
      .replace(/\bque ([AEIOUÉÈÊÎÔÛŒHaeiouéèêîôûœh])/g, 'qu’$1')
      .replace(/\s+/g, ' ')
      .trim();
  // every order of every subset of the pills (at most 7 pills) that starts with one of `starts`
  function* arrangements(n, starts, used = [], seq = []) {
    if (seq.length) yield seq;
    for (let i = 0; i < n; i++)
      if (!used[i] && (seq.length || starts.includes(i))) {
        used[i] = true;
        yield* arrangements(n, starts, used, [...seq, i]);
        used[i] = false;
      }
  }
  // What a sentence built from the pills says about the model { have, g, c }: a fact (true or false) or a
  // question (what it asks), or null when it is not one of the sentences the stories use
  function readPills(t, M) {
    const { have, g, c } = M;
    const N = `(\\d[\\d\\s\\u00a0]*) (?:${c.money ? '€' : `${c.p}|${c.s}`})`;
    const name = '(\\S+)';
    const v = (x) => Number(String(x).replace(/\D/g, ''));
    const is = (x) => x in have;
    const pr = (x) => (g[x] === 'f' ? 'elle' : 'il');
    const pair = (x, y) => (g[x] === 'f' && g[y] === 'f' ? 'elles' : 'eux');
    const both = (x, y) => (g[x] === 'f' && g[y] === 'f' ? 'elles' : 'ils');
    const combien = combienOf(c).replace('’', "[’']");
    let m;
    if ((m = t.match(new RegExp(`^${name} a ${N}$`))) && is(m[1])) return { fact: have[m[1]] === v(m[2]) };
    if (
      (m = t.match(new RegExp(`^${name} et ${name} ont ${N}(?: à (eux|elles) deux)?$`))) &&
      is(m[1]) &&
      is(m[2]) &&
      m[1] !== m[2]
    )
      return m[4] && m[4] !== pair(m[1], m[2]) ? null : { fact: have[m[1]] + have[m[2]] === v(m[3]) };
    if (
      (m = t.match(new RegExp(`^${name} a ${N} de (plus|moins) qu(?:e |’)${name}$`))) &&
      is(m[1]) &&
      is(m[4]) &&
      m[1] !== m[4]
    ) {
      const d = have[m[1]] - have[m[4]];
      return { fact: (m[3] === 'plus' ? d : -d) === v(m[2]) };
    }
    if ((m = t.match(new RegExp(`^${combien} ${name} a-t-(il|elle) \\?$`))) && is(m[1]))
      return m[2] === pr(m[1]) ? { asks: have[m[1]] } : null;
    if (
      (m = t.match(new RegExp(`^${combien} ${name} et ${name} ont-(ils|elles) en tout \\?$`))) &&
      is(m[1]) &&
      is(m[2]) &&
      m[1] !== m[2]
    )
      return m[3] === both(m[1], m[2]) ? { asks: have[m[1]] + have[m[2]] } : null;
    if (
      (m = t.match(new RegExp(`^${combien} ${name} a-t-(il|elle) de (plus|moins) qu(?:e |’)${name} \\?$`))) &&
      is(m[1]) &&
      is(m[4]) &&
      m[1] !== m[4]
    ) {
      if (m[2] !== pr(m[1])) return null;
      const d = have[m[1]] - have[m[4]];
      return { asks: m[3] === 'plus' ? d : -d };
    }
    return null;
  }

  generators.histoireDuSchema = {
    // histoireDuSchema (CE2–CM2): from a bar schema to the story — the pupil builds each sentence by tapping
    // word pills in order (story-steps `build`), the facts the schema shows then the question its « ? »
    // asks, then calculates the « ? ». Look-alike pills (the other child, a number of the schema in the wrong
    // place, « de plus » / « de moins ») make the false sentences; every true one is accepted (« Tom a 5 de
    // plus que Léa » or « Léa a 5 de moins que Tom »). params: classes (among A1.1, A1.2, A3.1, A3.2, A3.3),
    // number params of histoireProbleme
    generate(params = {}) {
      const classes = pickClasses(params, ['A1.1', 'A1.2', 'A3.1', 'A3.2', 'A3.3'], 'histoireDuSchema');
      for (let tries = 0; tries < 300; tries++) {
        const s = E.situation({ ...params, classes });
        if (s.people.length < 2 || !s.bm) continue;
        const c = CONTEXTS[s.ctx];
        const [P, Q] = s.people;
        const K = known(s);
        const have = { [P.name]: K.have[P.name], [Q.name]: K.have[Q.name] };
        const g = { [P.name]: P.g, [Q.name]: Q.g };
        const vals = [have[P.name], have[Q.name], have[P.name] + have[Q.name], Math.abs(have[P.name] - have[Q.name])];
        if (new Set(vals).size < 4 || vals.some((x) => !(x > 0))) continue;
        const M = { have, g, c };
        const q = (x) => qty(c, x);
        const pr = (X) => (X.g === 'f' ? 'elle' : 'il');
        const combien = combienOf(c);
        const bm = s.bm;
        const sc =
          bm.mode === 'part-whole'
            ? { kind: 'pw', whole: bm.whole, parts: [...bm.parts], names: bm.partLabels }
            : {
                kind: 'cmp',
                a: { name: bm.refLabel, v: bm.ref },
                b: { name: bm.compLabel, v: bm.compared },
                diff: bm.diff,
                longer: have[bm.refLabel] > have[bm.compLabel] ? 'a' : 'b',
              };
        if (sc.kind === 'pw' && (!sc.names || sc.names.join() !== [P.name, Q.name].join())) continue;
        // the sentences to build: the pills of each (look-alikes included)
        const stages = [];
        const hasFact = (X, Y) => [X.name, Y.name, 'a', q(have[X.name])];
        if (s.cls === 'A1.1' || s.cls === 'A3.1') {
          stages.push(hasFact(P, Q), hasFact(Q, P));
        } else if (s.cls === 'A1.2') {
          const T = have[P.name] + have[Q.name];
          const two = they(P, Q) === 'elles' ? 'à elles deux' : 'à eux deux';
          stages.push([`${P.name} et ${Q.name}`, 'ont', q(T), two, q(have[P.name])], hasFact(P, Q));
        } else {
          // A3.2 / A3.3: the known child, then the comparison
          const gap = Math.abs(have[P.name] - have[Q.name]);
          stages.push(hasFact(P, Q), [Q.name, P.name, 'a', q(gap), 'de plus que', 'de moins que']);
        }
        // the question: what the « ? » is
        const asks = s.answer;
        const prs = [...new Set([pr(P), pr(Q)])];
        let qp;
        if (s.cls === 'A1.1')
          qp = [combien, `${P.name} et ${Q.name}`, `ont-${they(P, Q)} en tout ?`, P.name, `a-t-${pr(P)} ?`];
        else if (s.cls === 'A3.1')
          qp = [
            combien,
            `${Q.name} a-t-${pr(Q)}`,
            `${P.name} a-t-${pr(P)}`,
            'de plus',
            'de moins',
            `que ${P.name} ?`,
            `que ${Q.name} ?`,
          ];
        else qp = [combien, Q.name, P.name, ...prs.map((x) => `a-t-${x} ?`)];
        stages.push(qp);
        // accepted sentences: every arrangement that says something true (facts) / asks the « ? » (question)
        const built = stages.map((pills, k) => {
          const last = k === stages.length - 1;
          const ok = new Set();
          // a sentence starts with a name (« Léa », « Léa et Tom ») or « Combien »
          const starts = pills
            .map((x, i) => (/^(Combien|\p{Lu})/u.test(x) && !/ a-t-/.test(x) ? i : -1))
            .filter((i) => i >= 0);
          for (const seq of arrangements(pills.length, starts)) {
            const t = joinPills(seq.map((i) => pills[i]));
            const r = readPills(t, M);
            if (r && (last ? r.asks === asks : r.fact)) ok.add(t);
          }
          return { pills: shuffle(pills), answers: [...ok] };
        });
        if (built.some((b) => !b.answers.length)) continue;
        // a fact stage must not say the other fact stage's sentence (one meaning per stage)
        const draw = miniSchemaSvg(sc).replace('max-h-[4.5rem] sm:max-h-24', 'max-h-28 sm:max-h-32');
        const html = `<div class="not-prose flex justify-center">${draw}</div>`;
        const texts = [
          'Écris ce que dit le schéma : touche les étiquettes dans l’ordre.',
          'Une autre phrase : ce que le schéma dit encore.',
          'Et la question : que cherche le « ? » du schéma ?',
        ];
        return {
          type: 'story-steps',
          title: 'Raconte le schéma',
          ss: {
            stages: [
              ...built.map((b, k) => ({
                html,
                ask: {
                  kind: 'build',
                  text: texts[k],
                  pills: b.pills,
                  answers: b.answers,
                  end: k === built.length - 1 ? '' : '.',
                  hint:
                    k === built.length - 1
                      ? 'La question doit chercher le « ? » du schéma.'
                      : 'Regarde le schéma : qui a combien ? Ta phrase doit dire vrai.',
                  done: '{}',
                },
              })),
              {
                html,
                ask: {
                  kind: 'number',
                  text: 'Voici ton histoire. Calcule ce que cache le « ? ».',
                  answer: String(asks),
                  unit: unitOf(c),
                },
              },
            ],
          },
        };
      }
      throw new Error('histoireDuSchema: no story');
    },
  };

  // ── Calculations in one line, with pills ────────────────────────────────
  // The value of a calculation (pill texts), or null: priorities and brackets, every step a whole positive
  // number, no brackets around a lone number (loose: any number, for a trap's wrong result)
  function exprValue(toks, loose = false) {
    let i = 0;
    const num = (t) => /^\d/.test(t ?? '');
    function factor() {
      const t = toks[i];
      if (t === '(') {
        i++;
        const r = expr();
        if (!r || r.single || toks[i] !== ')') return null;
        i++;
        return { v: r.v, single: false };
      }
      if (num(t)) {
        i++;
        return { v: Number(t.replace(/\D/g, '')), single: true };
      }
      return null;
    }
    function term() {
      let a = factor();
      while (a && (toks[i] === '×' || toks[i] === '÷')) {
        const op = toks[i++];
        const b = factor();
        if (!b) return null;
        const v = op === '×' ? a.v * b.v : a.v / b.v;
        a = loose || (Number.isInteger(v) && v > 0) ? { v, single: false } : null;
      }
      return a;
    }
    function expr() {
      let a = term();
      while (a && (toks[i] === '+' || toks[i] === '−')) {
        const op = toks[i++];
        const b = term();
        if (!b) return null;
        const v = op === '+' ? a.v + b.v : a.v - b.v;
        a = loose || v > 0 ? { v, single: false } : null;
      }
      return a;
    }
    const r = expr();
    return r && i === toks.length ? r.v : null;
  }
  // Every calculation the pills can write that uses all their numbers and gives `target` (the brackets are
  // optional), as the player joins pills; traps: those answers without their brackets, when that changes
  // the result (« Sans parenthèses, on fait d’abord × et ÷ »)
  function exprAnswers(pills, target) {
    const isNum = (t) => /^\d/.test(t);
    const nNums = pills.filter(isNum).length;
    const out = new Set();
    const walk = (seq, used, operand, depth, nums) => {
      if (!operand && depth === 0 && nums === nNums) {
        const toks = seq.map((i) => pills[i]);
        if (exprValue(toks) === target) out.add(joinPills(toks));
      }
      pills.forEach((t, i) => {
        if (used[i]) return;
        // the same pill text twice: take the first one free only
        if (pills.slice(0, i).some((u, j) => u === t && !used[j])) return;
        const ok = operand ? isNum(t) || (t === '(' && depth === 0) : /^[+−×÷]$/.test(t) || (t === ')' && depth === 1);
        if (!ok) return;
        used[i] = true;
        walk([...seq, i], used, operand ? t === '(' : t !== ')', depth + (t === '(') - (t === ')'), nums + isNum(t));
        used[i] = false;
      });
    };
    walk([], [], true, 0, 0);
    const answers = [...out];
    const traps = [];
    for (const a of answers) {
      if (!a.includes('(')) continue;
      const toks = a.split(' ').filter((t) => t !== '(' && t !== ')');
      const v = exprValue(toks, true);
      const t = joinPills(toks);
      if (v !== null && Math.abs(v - target) > 1e-9 && !answers.includes(t) && !traps.some((x) => x.answer === t))
        traps.push({
          answer: t,
          hint: toks.some((x) => x === '×' || x === '÷')
            ? 'Sans parenthèses, on calcule d’abord les × et les ÷. Mets des parenthèses autour de ce qu’il faut calculer en premier.'
            : 'Sans parenthèses, on calcule de gauche à droite. Mets des parenthèses autour de ce qu’il faut calculer en premier.',
        });
    }
    return { answers, traps };
  }
  // « (3 × 12 − 7) ÷ 5 » → its pills, one more operation sign as a look-alike, a pair of brackets always there
  function exprPills(expr) {
    const toks = String(expr)
      .match(/\(|\)|[+−×÷]|\d[\d\u00a0 ]*\d|\d/g)
      .map((t) => t.trim());
    if (!toks.includes('(')) toks.push('(', ')');
    const extra = shuffle(['+', '−', '×', '÷'].filter((o) => !toks.includes(o)))[0];
    // the numbers, then the signs, then the brackets (each group shuffled): easier to find on the tray
    const all = extra ? [...toks, extra] : toks;
    const isNum = (t) => /^\d/.test(t);
    return [...shuffle(all.filter(isNum)), ...shuffle(all.filter((t) => /^[+−×÷]$/.test(t))), '(', ')'];
  }
  const exprAsk = (pills, target) => {
    const { answers, traps } = exprAnswers(pills, target);
    return {
      kind: 'build',
      text: 'Écris le calcul en une seule ligne : touche les nombres, les signes et les parenthèses dans l’ordre.',
      pills,
      answers,
      ...(traps.length && { traps }),
      end: '',
      placeholder: 'Ton calcul…',
      hint: 'Utilise tous les nombres du calcul. Que faut-il calculer en premier ?',
      done: 'En une ligne : {}',
    };
  };

  generators.calculEnLigne = {
    // calculEnLigne (CM1–CM2): a two-step problem (problemeEtapes' structures) — write its calculation in
    // one line with pills (the numbers, the signs, one more sign, a pair of brackets): « (33 − 7) + 33 »,
    // every order that gives the answer accepted, the one without its brackets explained; then calculate
    // (story-steps). params: structures, contexts, min, max, maxFactor, maxGroups (those of problemeEtapes)
    generate(params = {}) {
      const calc = (t) => {
        const m = String(t)
          .replace(/[\s\u00a0]/g, '')
          .match(/^(\d+)([+−×÷])(\d+)=(\d+)$/);
        return m && { a: Number(m[1]), op: m[2], b: Number(m[3]), v: Number(m[4]) };
      };
      for (let tries = 0; tries < 200; tries++) {
        const s = E.twoStep(params);
        const i = calc(s.interm.calc);
        const f = calc(s.final.calc);
        if (!i || !f) continue;
        const nums = numsOf(s.facts.join(' '));
        if (![i.a, i.b].every((x) => nums.includes(x))) continue;
        // the final calculation uses the first answer once, and a number of the story
        const side = f.a === i.v && f.b !== i.v ? 'a' : f.b === i.v && f.a !== i.v ? 'b' : null;
        if (!side || nums.includes(i.v) || !nums.includes(side === 'a' ? f.b : f.a)) continue;
        const inner = `(${nb(i.a)} ${i.op} ${nb(i.b)})`;
        const right = side === 'a' ? `${inner} ${f.op} ${nb(f.b)}` : `${nb(f.a)} ${f.op} ${inner}`;
        const pills = exprPills(right);
        const ask = exprAsk(pills, s.final.v);
        if (!ask.answers.length || ask.answers.length > 12) continue;
        const html = story(s.facts, s.final.q);
        return {
          type: 'story-steps',
          title: 'Le calcul en une ligne',
          ss: {
            stages: [
              { html, ask },
              { html, ask: { kind: 'number', text: 'Calcule.', answer: String(s.final.v), unit: unitOf(s.c) } },
            ],
          },
        };
      }
      throw new Error('calculEnLigne: no two-step story');
    },
  };

  // ── Realistic answers (Verschaffel, Greer & De Corte 2000; Silver et al. 1993) ──────────────────
  // peutOnRepondre (CE2–CM2): can the question be answered with what the story says? Answerable stories
  // may carry a sentence about another child (no help); the others have one of their numbers said about
  // another child (« Sam a 12 billes. Léa a 4 billes de moins que Tom. Combien Tom a-t-il de billes ? »):
  // the pupil says what is missing among what is given, what is looked for and the other child's
  // number, then the full story comes back and is solved (story-steps). Only states and comparisons are
  // moved to the other child: « Sam gagne 5 billes » would leave Tom's billes unchanged, an answer.
  // params: classes (among A1.2, A2.1, A2.2, A2.3, A2.4, A3.1, A3.2, A3.3), possible (share of answerable
  // stories, 0.5), extra (share of answerable stories with a sentence about another child, 0.6),
  // questionFirst, number params of histoireProbleme
  const POSSIBLE_CLASSES = ['A1.2', 'A2.1', 'A2.2', 'A2.3', 'A2.4', 'A3.1', 'A3.2', 'A3.3'];
  // every « il / elle » of a story named, so that a sentence can move to another child
  const nameAll = (fact, P) => fact.replace(/^(Il|Elle) /, `${P.name} `).replace(/, (il|elle) /, `, ${P.name} `);
  const nameQuestion = (q, P) =>
    q.replace(/^(Combien (?:de |d’)\S+) (a-t-(?:il|elle)|avait-(?:il|elle))/, `$1 ${P.name} $2`);
  const YES = '✅ Oui, on peut répondre.';
  const NO = '🧩 Non, il manque une information.';
  generators.peutOnRepondre = {
    generate(params = {}) {
      const classes = pickClasses(params, POSSIBLE_CLASSES, 'peutOnRepondre');
      const possible = Math.random() < (params.possible ?? 0.5);
      for (let tries = 0; tries < 300; tries++) {
        const s = E.situation({ ...params, classes });
        const c = CONTEXTS[s.ctx];
        const [P, Q] = s.people;
        if (!s.cls.startsWith('A2') && !Q) continue; // two children
        const facts = s.facts;
        // a story with a sentence moved or added: its « il / elle » named after it, and in the question
        const named = (fs, from) => fs.map((f, i) => (i > from ? nameAll(f, P) : f));
        const question = nameQuestion(s.question, P);
        const plainQ = params.questionFirst ? question : s.question; // a question read first names its child
        const nums = numsOf(facts.join(' '));
        if (nums.length !== 2 || new Set([...nums, s.answer]).size < 3) continue;
        const own = (X) => (c.money ? `L’argent ${de(X.name)}` : `Les ${c.p} ${de(X.name)}`);
        const up = { 'A2.1': true, 'A2.2': false, 'A2.3': nums[1] > nums[0], 'A2.4': s.sign === '+' }[s.cls];
        const at = {
          start: `Ce ${que(P.name)} avait au début`,
          end: `Ce ${que(P.name)} a à la fin`,
          change: `Ce ${que(P.name)} a ${(up ? c.gain : c.loss).pp}`,
        };
        const diff = Q && `La différence entre ${P.name} et ${Q.name}`;
        const pair = Q && `Ce ${que(P.name)} et ${Q.name} ont ${both(P, Q).toLowerCase()}`;
        // what each fact gives, who it is about (moved to the other child), and what the question looks for
        const plan = {
          'A1.2': () => ({
            gives: [
              [pair, Q],
              [own(P), P],
            ],
            asked: own(Q),
          }),
          'A2.1': () => ({ gives: [[at.start, P], [at.change]], asked: at.end }),
          'A2.2': () => ({ gives: [[at.start, P], [at.change]], asked: at.end }),
          'A2.3': () => ({
            gives: [
              [at.start, P],
              [at.end, P],
            ],
            asked: at.change,
          }),
          'A2.4': () => ({ gives: [[at.change], [at.end, P]], asked: at.start }),
          'A3.1': () => ({
            gives: [
              [own(P), P],
              [own(Q), Q],
            ],
            asked: diff,
          }),
          'A3.2': () => ({
            gives: [
              [own(P), P],
              [diff, Q],
            ],
            asked: own(Q),
          }),
          'A3.3': () => ({
            gives: [
              [own(P), P],
              [diff, P],
            ],
            asked: own(Q),
          }),
        }[s.cls]?.();
        if (!plan || plan.gives.some(([label]) => !label)) continue;
        const html = (fs, q = question) => tell(fs, q, params.questionFirst);
        const R = otherChild(s.people);
        const answerStage = (h, text) => ({
          html: h,
          ask: {
            kind: 'number',
            text,
            answer: String(s.answer),
            unit: unitOf(c),
            ...(s.traps.length && { traps: s.traps }),
          },
        });
        if (possible) {
          let shown = facts;
          if (Math.random() < (params.extra ?? 0.6)) {
            const v = rand(Math.max(2, params.min ?? 2), params.max ?? 100);
            if ([...nums, s.answer].includes(v)) continue;
            const other = `${R.name} a ${S(qty(c, v))}.`;
            shown = Math.random() < 0.5 ? [other, ...facts] : [...named(facts, -1), other];
          }
          return {
            type: 'story-steps',
            title: 'Peut-on répondre\u00a0?',
            ss: {
              stages: [
                {
                  html: html(shown, shown === facts ? plainQ : question),
                  ask: {
                    kind: 'choice',
                    text: 'Ne calcule pas encore. Peut-on répondre à la question\u00a0?',
                    choices: [YES, NO],
                    answer: 0,
                    done: '{}',
                  },
                },
                answerStage(html(shown, shown === facts ? plainQ : question), 'Alors calcule et réponds.'),
              ],
            },
          };
        }
        // the fact moved to another child of the same gender (« il / elle » stay right)
        const movable = plan.gives.map((g, k) => k).filter((k) => plan.gives[k][1]);
        const k = randItem(movable);
        const [missing, who] = plan.gives[k];
        const R2 = otherChild(s.people, who.g);
        if (!R2) continue;
        const moved = named(facts, k - 1).map((f, i) => (i === k ? f.replace(who.name, R2.name) : f));
        if (moved[k] === facts[k]) continue;
        const labels = [missing, plan.gives[1 - k][0], plan.asked, own(R2)];
        if (new Set(labels).size < labels.length) continue;
        const choices = shuffle(labels);
        return {
          type: 'story-steps',
          title: 'Peut-on répondre\u00a0?',
          ss: {
            stages: [
              {
                html: html(moved),
                ask: {
                  kind: 'choice',
                  text: 'Ne calcule pas encore. Peut-on répondre à la question\u00a0?',
                  choices: [YES, NO],
                  answer: 1,
                  done: '{}',
                },
              },
              {
                html: html(moved),
                ask: {
                  kind: 'choice',
                  text: 'Que faudrait-il savoir pour répondre\u00a0?',
                  choices,
                  answer: choices.indexOf(missing),
                  done: 'Il manque\u00a0: {}.',
                },
              },
              answerStage(
                `<p class="font-semibold" data-note>🧩 Voici l’histoire avec ce qui manquait.</p>${html(facts, plainQ)}`,
                'Maintenant, calcule et réponds.'
              ),
            ],
          },
        };
      }
      throw new Error('peutOnRepondre: no story');
    },
  };

  // peutOnRepondreEtapes (CM1–CM2): a two-step story; in about half of them one number is blurred
  // (« il perd plusieurs cartes », « de l’argent »; never a comparison's number). Can the question be
  // answered? If not: without that number, can step 1 still be done (« Combien de cartes Noah a-t-il
  // achetées ? »)? — it can when the blurred number only serves step 2; then the pupil does it. Then the
  // number comes back and the problem is finished (story-steps). An answerable story is solved in its two
  // steps. params: structures (problemeEtapes' twoStep: comparer-total, deux-changements, acheter-retirer,
  // reunir-partager, fois-total, partie-comparer), possible (0.4), step2 (share of blurred numbers that
  // only step 2 needs, when the story has one: 0.7), number params of problemeEtapes
  const BLUR_STRUCTURES = [
    'comparer-total',
    'deux-changements',
    'acheter-retirer',
    'reunir-partager',
    'fois-total',
    'partie-comparer',
  ];
  // one number of a story said without it: « <strong>5 paquets</strong> » → « plusieurs paquets »
  function blurOne(c, html, k) {
    let i = -1;
    return html.replace(/(coûte )?<strong>([^<]*)<\/strong>( de (?:plus|moins))?/g, (all, cost, q, cmp) => {
      if (++i !== k) return all;
      if (cost) return 'coûte quelques euros'; // « Chaque cahier coûte de l’argent » says nothing
      if (/ fois$/.test(q)) return 'plusieurs fois';
      if (cmp) return `${c.money ? 'quelques euros' : `quelques ${c.p}`}${cmp}`;
      if (/€$/.test(q)) return 'de l’argent';
      return `plusieurs ${q.replace(/^[\d\s\u00a0]+/, '')}`;
    });
  }
  const STEP_ONLY = 'C’est la réponse de l’étape 1. La question de l’histoire demande autre chose : continue !';
  generators.peutOnRepondreEtapes = {
    generate(params = {}) {
      const structures = [].concat(params.structures ?? BLUR_STRUCTURES).filter((x) => BLUR_STRUCTURES.includes(x));
      if (!structures.length) throw new Error(`peutOnRepondreEtapes: structures among ${BLUR_STRUCTURES.join(', ')}`);
      const possible = Math.random() < (params.possible ?? 0.4);
      for (let tries = 0; tries < 200; tries++) {
        const s = E.twoStep({ min: 10, max: 1000, maxFactor: 5, maxGroups: 6, ...params, structures });
        if (!s) continue;
        const facts = s.facts.join(' ');
        const nums = numsOf(facts);
        if (s.final.v === s.interm.v || new Set(nums).size < nums.length) continue; // each number tells one thing
        const unit = unitOf(s.c);
        const stepTrap = [{ answer: String(s.interm.v), hint: STEP_ONLY, kind: 'step' }];
        const yesNo = (answer) => ({
          kind: 'choice',
          text: 'Ne calcule pas encore. Peut-on répondre à la question\u00a0?',
          choices: [YES, NO],
          answer,
          done: '{}',
        });
        if (possible)
          return {
            type: 'story-steps',
            title: 'Peut-on répondre\u00a0?',
            ss: {
              stages: [
                { html: story(s.facts, s.final.q), ask: yesNo(0) },
                {
                  html: story(s.facts, s.final.q),
                  ask: {
                    kind: 'number',
                    text: `Étape 1\u00a0: ${s.interm.q}`,
                    answer: String(s.interm.v),
                    unit,
                    done: `Étape 1\u00a0: {} ${unit}`,
                  },
                },
                {
                  html: story(s.facts, s.final.q),
                  ask: {
                    kind: 'number',
                    text: 'Réponds maintenant à la question.',
                    answer: String(s.final.v),
                    unit,
                    traps: stepTrap,
                  },
                },
              ],
            },
          };
        // the number only step 2 needs: the one step 1's calculation does not use (« 2 × 13 »: not 566 €)
        const used = (s.interm.calc.split('=')[0].match(/\d[\d\s\u00a0]*/g) || []).map((x) =>
          Number(x.replace(/\D/g, ''))
        );
        const left = nums.map((v, i) => i).filter((i) => !used.includes(nums[i]));
        const late = left.length === 1 && nums.length === 3 ? left[0] : -1;
        // never a comparison's number: « plusieurs fois moins », « quelques timbres de plus » read as if the
        // relation were known; only plain amounts are blurred (« plusieurs autocollants », « de l’argent »)
        const plainAt = [...facts.matchAll(/<strong>([^<]*)<\/strong>( de (?:plus|moins))?/g)].map(
          (m) => !m[2] && !/ fois$/.test(m[1])
        );
        const early = nums.map((v, i) => i).filter((i) => i !== late && plainAt[i]);
        if (!early.length) continue;
        const k = late >= 0 && Math.random() < (params.step2 ?? 0.7) ? late : randItem(early);
        const blurred = blurOne(s.c, facts, k);
        if (blurred === facts || numsOf(blurred).length !== nums.length - 1) continue;
        const can = k === late;
        const shown = `<p>${blurred}</p><p>${s.final.q}</p>`;
        const stages = [
          { html: shown, ask: yesNo(1) },
          {
            html: shown,
            ask: {
              kind: 'choice',
              text: `Sans ce nombre, peut-on au moins faire l’étape 1\u00a0: «\u00a0${s.interm.q}\u00a0»\u00a0?`,
              choices: ['Oui, l’étape 1 est possible.', 'Non, l’étape 1 aussi a besoin de ce nombre.'],
              answer: can ? 0 : 1,
              done: '{}',
            },
          },
        ];
        if (can)
          stages.push({
            html: shown,
            ask: {
              kind: 'number',
              text: `Fais l’étape 1\u00a0: ${s.interm.q}`,
              answer: String(s.interm.v),
              unit,
              done: `Étape 1\u00a0: {} ${unit}`,
            },
          });
        stages.push({
          html: `<p class="font-semibold" data-note>🧩 Voici l’histoire avec le nombre qui manquait.</p>${story(s.facts, s.final.q)}`,
          ask: {
            kind: 'number',
            text: can ? 'Termine le problème.' : 'Maintenant, calcule et réponds.',
            answer: String(s.final.v),
            unit,
            traps: stepTrap,
          },
        });
        return { type: 'story-steps', title: 'Peut-on répondre\u00a0?', ss: { compactDone: true, stages } };
      }
      throw new Error('peutOnRepondreEtapes: no story');
    },
  };

  // resteEnContexte (CE2–CM2): a division with a remainder told as a story; the question decides what the
  // remainder means (Silver, Shapiro & Deutsch 1993: « 130 enfants, des cars de 50 places » → 3 cars, not
  // 2 nor 2,6): up (one more box for what is left: cars, boîtes pour tout ranger, billets, voyages), down
  // (only the full ones: boîtes pleines, équipes complètes, livres achetés, morceaux coupés) or reste (what
  // is left). aide guide: how many times b in N, what is left, the drawing (full boxes and what is left)
  // and what to do with it, then the answer; seul: the answer only. Traps: the quotient, one more, the
  // remainder, the decimal quotient, each with a hint that says what the story needs.
  // params: kinds (up / down / reste), aide (guide / seul), size (small: boxes of 2–10, N ≤ 100 | big:
  // up to 50, N ≤ 1 000 | huge: N ≤ 5 000), exact (share of divisions with no remainder, 0)
  const REST_CONTEXTS = [
    {
      id: 'car',
      maxN: 600,
      full: 'complet',
      thing: ['enfant', 'enfants', '🧒'],
      box: ['car', 'cars', '🚌', false],
      sizes: { small: [4, 5, 6, 8], big: [20, 25, 30, 40, 50], huge: [45, 50, 55, 60] },
      setup: (N, b, name) =>
        `${S(`${nb(N)} enfants`)} partent en sortie. ${name === 'small' ? 'Un minibus' : 'Un car'} peut emmener ${S(`${b} enfants`)}.`,
      word: (size) => (size === 'small' ? ['minibus', 'minibus'] : ['car', 'cars']),
      up: (w) => `Combien de ${w[1]} faut-il pour emmener tous les enfants\u00a0?`,
      down: (w) => `Combien de ${w[1]} seront complets\u00a0?`,
      reste: (w) => `Combien d’enfants n’auront pas de place si on prend seulement des ${w[1]} complets\u00a0?`,
      left: (r) => `${nb(r)} enfant${r > 1 ? 's' : ''} n’${r > 1 ? 'ont' : 'a'} pas de place`,
    },
    {
      id: 'oeufs',
      full: 'pleine',
      thing: ['œuf', 'œufs', '🥚'],
      box: ['boîte', 'boîtes', '📦', true],
      sizes: { small: [6, 10], big: [6, 10, 12, 30], huge: [12, 30] },
      setup: (N, b) => `À la ferme, on a ramassé ${S(`${nb(N)} œufs`)}. On les range dans des boîtes de ${S(b)}.`,
      up: () => 'Combien de boîtes faut-il pour ranger tous les œufs\u00a0?',
      down: () => 'Combien de boîtes pleines peut-on remplir\u00a0?',
      reste: () => 'Combien d’œufs restent en dehors des boîtes pleines\u00a0?',
      left: (r) => `${nb(r)} œuf${r > 1 ? 's' : ''} n’${r > 1 ? 'ont' : 'a'} pas de boîte`,
    },
    {
      id: 'equipes',
      maxN: 500,
      full: 'complète',
      thing: ['enfant', 'enfants', '🧒'],
      box: ['équipe', 'équipes', '👕', true],
      sizes: { small: [3, 4, 5, 6], big: [5, 6, 7, 8, 11, 15], huge: [11, 12, 15] },
      setup: (N, b) => `${S(`${nb(N)} enfants`)} font un tournoi. On forme des équipes de ${S(`${b} joueurs`)}.`,
      down: () => 'Combien d’équipes complètes peut-on former\u00a0?',
      reste: () => 'Combien d’enfants restent sans équipe\u00a0?',
    },
    {
      id: 'livres',
      full: '',
      thing: ['euro', 'euros', '🪙'],
      box: ['livre', 'livres', '📕', false],
      money: true,
      sizes: { small: [2, 3, 4, 5, 6, 7, 8, 9], big: [6, 7, 8, 9, 12, 15], huge: [12, 15, 18, 25] },
      setup: (N, b, size, P) => `${P.name} a ${S(`${nb(N)}\u00a0€`)}. Un livre coûte ${S(`${b}\u00a0€`)}.`,
      down: (w, P) => `Combien de livres ${P.name} peut-${P.g === 'f' ? 'elle' : 'il'} acheter au plus\u00a0?`,
      reste: (w, P) =>
        `S’${P.g === 'f' ? 'elle' : 'il'} achète le plus de livres possible, combien d’euros lui restera-t-il\u00a0?`,
    },
    {
      id: 'billets',
      full: '',
      thing: ['euro', 'euros', '🪙'],
      box: ['billet', 'billets', '💶', false],
      money: true,
      sizes: { small: [5, 10], big: [10, 20], huge: [20, 50] },
      setup: (N, b, size, P) =>
        `${P.name} doit payer ${S(`${nb(N)}\u00a0€`)}. ${P.g === 'f' ? 'Elle' : 'Il'} n’a que des billets de ${S(`${b}\u00a0€`)}.`,
      up: (w, P) => `Combien de billets ${P.name} doit-${P.g === 'f' ? 'elle' : 'il'} donner, au moins\u00a0?`,
      left: (r) => `il manque encore ${nb(r)}\u00a0€`,
    },
    {
      id: 'ruban',
      full: '',
      thing: ['cm', 'cm', '🎀'],
      box: ['morceau', 'morceaux', '✂️', false],
      unit: 'cm',
      sizes: { small: [5, 10], big: [12, 15, 25, 30], huge: [35, 45, 75] },
      setup: (N, b, size, P) =>
        `${P.name} a un ruban de ${S(`${nb(N)}\u00a0cm`)}. ${P.g === 'f' ? 'Elle' : 'Il'} y coupe des morceaux de ${S(`${b}\u00a0cm`)}.`,
      down: (w, P) => `Combien de morceaux ${P.name} peut-${P.g === 'f' ? 'elle' : 'il'} couper\u00a0?`,
      reste: () => 'Quelle longueur de ruban reste-t-il\u00a0?',
    },
    {
      id: 'album',
      maxN: 2000,
      full: 'complète',
      thing: ['photo', 'photos', '📷'],
      box: ['page', 'pages', '📒', true],
      sizes: { small: [4, 6, 8], big: [6, 8, 9, 12], huge: [12, 16, 24] },
      setup: (N, b, size, P) =>
        `${P.name} a ${S(`${nb(N)} photos`)}. ${P.g === 'f' ? 'Elle' : 'Il'} en colle ${S(b)} sur chaque page de son album.`,
      up: () => 'Combien de pages lui faut-il pour coller toutes ses photos\u00a0?',
      down: () => 'Combien de pages seront complètes\u00a0?',
      left: (r) => `${nb(r)} photo${r > 1 ? 's' : ''} n’${r > 1 ? 'ont' : 'a'} pas de page`,
    },
    {
      id: 'ascenseur',
      maxN: 200,
      full: '',
      thing: ['personne', 'personnes', '🧑'],
      box: ['voyage', 'voyages', '🛗', false],
      sizes: { small: [3, 4, 5, 6], big: [6, 8, 10, 12], huge: [12, 15, 20] },
      setup: (N, b) =>
        `${S(`${nb(N)} personnes`)} attendent l’ascenseur. Il peut monter ${S(`${b} personnes`)} à chaque voyage.`,
      up: () => 'Combien de voyages faut-il, au moins, pour monter tout le monde\u00a0?',
      left: (r) => `${nb(r)} personne${r > 1 ? 's' : ''} attend${r > 1 ? 'ent' : ''} encore en bas`,
    },
    {
      id: 'tables',
      maxN: 400,
      full: 'complète',
      thing: ['invité', 'invités', '🧑'],
      box: ['table', 'tables', '🍽️', true],
      sizes: { small: [4, 6, 8], big: [6, 8, 10, 12], huge: [8, 10, 12] },
      setup: (N, b) => `${S(`${nb(N)} invités`)} viennent à la fête. Une table a ${S(`${b} places`)}.`,
      up: () => 'Combien de tables faut-il pour que tous les invités soient assis\u00a0?',
      down: () => 'Combien de tables seront complètes\u00a0?',
      left: (r) => `${nb(r)} invité${r > 1 ? 's' : ''} n’${r > 1 ? 'ont' : 'a'} pas de place`,
    },
  ];
  const REST_N = { small: [10, 100], big: [60, 1000], huge: [400, 5000] };

  // q full boxes (at most 6 drawn: 5, « … », the last) and what is left; data-reste for the oracle
  function resteSvg(q, b, r, C) {
    const shown = q > 6 ? [0, 1, 2, 3, 4, -1, q - 1] : [...Array(q).keys()];
    const W = 46;
    const gap = 6;
    const loose = r === 0 ? 0 : r <= 6 ? r : 1;
    const width = shown.length * (W + gap) + (r ? 20 + Math.max(loose, 2) * 22 : 0) + 8;
    const T = (x, y, t, size = 13, extra = '') =>
      `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="currentColor"${extra}>${t}</text>`;
    let out = '';
    shown.forEach((k, i) => {
      const x = 4 + i * (W + gap);
      if (k < 0) {
        out += T(x + W / 2, 40, '…', 20);
        return;
      }
      out +=
        `<rect x="${x}" y="8" width="${W}" height="44" rx="7" fill="var(--a-soft, #e0f2fe)" stroke="currentColor" stroke-width="1.5" data-box="${b}"/>` +
        `<text x="${x + W / 2}" y="28" text-anchor="middle" font-size="15" aria-hidden="true">${C.box[2]}</text>` +
        T(x + W / 2, 46, nb(b), 12);
    });
    const xr = 4 + shown.length * (W + gap) + 14;
    if (r) {
      if (r <= 6)
        for (let i = 0; i < r; i++)
          out += `<text x="${xr + 10 + i * 22}" y="36" text-anchor="middle" font-size="17" aria-hidden="true" data-loose="1">${C.thing[2]}</text>`;
      else
        out += `<text x="${xr + 22}" y="36" text-anchor="middle" font-size="17" aria-hidden="true">${C.thing[2]}</text>`;
      out += `<rect x="${xr - 4}" y="12" width="${Math.max(loose, 2) * 22 + 8}" height="36" rx="7" fill="none" stroke="var(--a, #f59e0b)" stroke-width="2" stroke-dasharray="4 3"/>`;
    }
    const label = (x, t) => T(x, 70, t, 12, ' fill-opacity="0.85"');
    out += label((4 + shown.length * (W + gap)) / 2, `${nb(q)} ${q > 1 ? C.box[1] : C.box[0]} de ${nb(b)}`);
    if (r) out += label(xr + (Math.max(loose, 2) * 22) / 2, `reste ${nb(r)}`);
    return (
      `<svg viewBox="0 0 ${width} 78" width="${Math.min(width, 460)}" class="max-w-full h-auto" role="img" aria-label="${nb(q)} ${C.box[1]} de ${nb(b)}, reste ${nb(r)}" data-reste='${JSON.stringify({ q, b, r })}'>` +
      out +
      `</svg>`
    );
  }

  generators.resteEnContexte = {
    generate(params = {}) {
      const kinds = [].concat(params.kinds ?? ['up', 'down', 'reste']);
      const size = params.size ?? 'small';
      const [lo, hi] = [params.minN ?? REST_N[size][0], params.maxN ?? REST_N[size][1]];
      for (let tries = 0; tries < 500; tries++) {
        const kind = randItem(kinds);
        const C = randItem(REST_CONTEXTS.filter((x) => x[kind]));
        if (!C) throw new Error(`resteEnContexte: no context for ${kind}`);
        const P = randItem(PEOPLE);
        const b = randItem(C.sizes[size]);
        const exact = Math.random() < (params.exact ?? 0);
        const N = rand(lo, hi);
        const q = Math.floor(N / b);
        const r = N % b;
        if (C.maxN && N > C.maxN) continue; // a school trip, not a town
        if (q > (params.maxQ ?? { small: 10, big: 50, huge: 200 }[size])) continue;
        if (q < 2 || (exact ? r !== 0 : r === 0)) continue;
        const w = C.word ? C.word(size) : [C.box[0], C.box[1]];
        const answer = kind === 'up' ? q + (r ? 1 : 0) : kind === 'down' ? q : r;
        const unit = C.money ? '€' : C.unit || (kind === 'reste' ? C.thing[1] : w[1]);
        const story = `<p>${C.setup(N, b, size, P)}</p><p>${C[kind](w, P)}</p>`;
        const boxes = (n) => `${nb(n)} ${n > 1 ? w[1] : w[0]}`;
        // what a pupil may answer instead, and why it does not fit the story
        const traps = [];
        const trap = (v, hint) => {
          const t = String(v);
          if (t !== String(answer) && !traps.some((x) => x.answer === t)) traps.push({ answer: t, hint });
        };
        if (kind === 'up') {
          if (r) trap(q, `Avec ${boxes(q)}, ${C.left(r)}. Il en faut ${C.box[3] ? 'une' : 'un'} de plus.`);
          else trap(q + 1, `${nb(N)} = ${nb(q)} × ${nb(b)} : il ne reste rien, pas besoin d’en ajouter.`);
        }
        const rest = C.money
          ? `${nb(r)}\u00a0€`
          : C.unit
            ? `${nb(r)}\u00a0${C.unit}`
            : `${nb(r)} ${r > 1 ? C.thing[1] : C.thing[0]}`;
        if (kind === 'down' && r)
          trap(
            q + 1,
            `Après ${boxes(q)}, il ne reste que ${rest}\u00a0: pas assez pour ${C.box[3] ? 'une' : 'un'} ${w[0]}${C.full ? ` ${C.full}` : ''} de plus.`
          );
        if (kind !== 'reste' && r) trap(r, `${nb(r)}, c’est ce qui reste. La question demande combien ${de(w[1])}.`);
        if (kind === 'reste') {
          trap(q, `${nb(q)}, c’est le nombre ${de(w[1])}. La question demande ce qui reste.`);
        }
        const dec = N / b;
        if (kind !== 'reste' && r && (N * 100) % b === 0) {
          const d = String(dec).replace('.', ',');
          trap(
            d,
            `${d} ${w[1]}, ce n’est pas possible\u00a0: on compte des ${w[1]} ${C.box[3] ? 'entières' : 'entiers'}. Que fait-on du reste\u00a0?`
          );
        }
        const answerAsk = {
          kind: 'number',
          text: params.aide === 'seul' ? 'Réponds à la question.' : 'Réponds maintenant à la question.',
          answer: String(answer),
          unit,
          traps,
        };
        if (params.aide === 'seul')
          return {
            type: 'story-steps',
            title: 'Que faire du reste\u00a0?',
            ss: { stages: [{ html: story, ask: answerAsk }] },
          };
        const pic = `<div class="not-prose flex justify-center">${resteSvg(q, b, r, C)}</div>`;
        const leftWord = C.money ? 'euros' : C.unit ? 'centimètres' : C.thing[1];
        const MEANS = {
          up: `Il faut ${C.box[3] ? 'une' : 'un'} ${w[0]} de plus.`,
          down: C.full
            ? `On ne compte que les ${w[1]} ${C.full}s.`
            : `Pas assez pour ${C.box[3] ? 'une' : 'un'} ${w[0]} de plus\u00a0: on le laisse.`,
          reste: 'C’est la réponse.',
        };
        const means = shuffle(Object.keys(MEANS));
        const stages = [
          {
            html: story,
            ask: {
              kind: 'number',
              text: `D’abord, la division\u00a0: dans ${nb(N)}, combien de fois ${nb(b)}\u00a0?`,
              answer: String(q),
              done: `${nb(q)} fois ${nb(b)}`,
            },
          },
          {
            html: story,
            ask: {
              kind: 'number',
              text: `Et combien ${de(leftWord)} reste-t-il\u00a0?`,
              answer: String(r),
              done: `${nb(N)} = ${nb(q)} × ${nb(b)} + ${nb(r)}`,
            },
          },
        ];
        if (r)
          stages.push({
            html: story + pic,
            ask: {
              kind: 'choice',
              text: `Il reste ${rest}. Pour répondre à la question, qu’en fait-on\u00a0?`,
              choices: means.map((k) => MEANS[k]),
              cols: true,
              answer: means.indexOf(kind),
              done: '{}',
            },
          });
        stages.push({ html: story + pic, ask: answerAsk });
        return { type: 'story-steps', title: 'Que faire du reste\u00a0?', ss: { compactDone: true, stages } };
      }
      throw new Error('resteEnContexte: no division');
    },
  };

  Object.defineProperty(generators, 'drawings', { value: { unitBarsSvg, unitValue }, enumerable: false });

  if (node) module.exports = generators;
  else Object.assign((root.AppGenerators = root.AppGenerators || {}), generators);
})(typeof window !== 'undefined' ? window : globalThis);
