# Data provenance and licences

## Code

All source in `src/` is MIT-licensed (see `LICENSE`). It is original code written for the Universo Inédito project and published here independently. It contains no credentials, user data or application-specific logic.

## Dependency

- [`astronomy-engine`](https://github.com/cosinekitty/astronomy) 2.1.19 by Don Cross, MIT licence. Provides all positions (Sun, Moon, precession, rise/set). Pinned exactly.

## Example data (`examples/showers.json`)

The library ships **no astronomical catalogue**. The example file contains three **synthetic** showers (ids start with `synthetic-`) whose radiants and solar longitudes were invented for the demos and tests. They do not describe real meteor showers, and no third-party data is included in this repository.

To use a real shower, take its radiant position (J2000 right ascension and declination, degrees) and its time of maximum from a source whose terms you have checked, such as the annual calendar of the [International Meteor Organization](https://www.imo.net/), and pass them to the functions.
