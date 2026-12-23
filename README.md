# Linewatch

When a delivery to a car plant goes wrong, somebody has to find out when production stops and how to get the parts there another way.
Linewatch does that in seconds: it reads the message, does the sums, orders the small things itself and asks the buyer about the big ones.

![Linewatch compares three ways to bring new control units, and the globe shows the route of the best one](assets/linewatch.jpg)

**Winner of the GTW x Chalmers hackathon 2026.** This is a clean rewrite of what we built there.

## Try it

Open **https://arasaka-inc.github.io/linewatch/** and press *Play a case*. After that, *See how it works* shows the rules as a flow chart with the path your case took, and with *Write your own* you pick what goes wrong: which part, from which factory, and how late, lost or damaged it is.

On your own computer, with [Node](https://nodejs.org) 22 or newer:

```sh
npm start        # http://localhost:8080
npm test
```

There is nothing to install or build.

## How it works

Everything runs in the browser. The cases you play and the ones you write go through the same code, in `src/engine`:

| Step | File |
|---|---|
| Read the message: which part, what happened, how long, how many. | `read.js` |
| Work out how long the stock lasts. If at least 6 hours are always left, do nothing. | `line.js` |
| Try every factory that makes the part, by truck, express truck and plane: price, arrival, and the chance to be in time over 400 simulated trips. | `rescue.js` |
| Take the cheapest way that is at least 90% sure. Order it if it costs at most €25,000 and is not dangerous goods. Otherwise the buyer decides. | `decide.js` |
| Put it together and write the notification: *Order* and *Reject*, or *Cancel order* when it is ordered already. | `story.js` |

The page (`src/page`) plays that story step by step. The globe is one canvas: about 11,500 dots, and routes along real roads, ferries and sea lanes.

## What is real and what is not

The plant, the companies, stock and prices are made up. The cities and distances are real. Nothing is ever booked.
The hackathon version read messages with NVIDIA's Nemotron models. This one uses plain rules that know the words of these messages, so it needs no keys and no server.

## Creators

- [@arasaka-inc](https://github.com/arasaka-inc)
- [@maxsandahl](https://github.com/maxsandahl)
- [@alexwernerrr](https://github.com/alexwernerrr)

## License

The code is under the [MIT License](LICENSE). The map data and the font keep their own:

Land outline: [Natural Earth](https://www.naturalearthdata.com), public domain.
Roads: simplified from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL. Sea lanes: simplified from Eurostat's network ([searoute](https://github.com/eurostat/searoute)); some are drawn by hand.
Font: Familjen Grotesk, [Open Font License](assets/familjen-grotesk-OFL.txt).
