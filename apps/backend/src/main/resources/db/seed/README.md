# Seed data

| Folder | Profiles | Contents |
|---|---|---|
| `db/seed` | `dev` | Test accounts with a known password |
| `db/showcase` | `dev`, `demo` | Fictional specialists and clients |
| `db/demo` | `demo` | Removes passwords from the fictional accounts, so nobody can sign in to them |

`V20261109170000__add_base_showcase_specialists.sql` adds Anna and Boris where `db/seed` has not already done it.

`V20261109180000__add_specialist_avatars.sql` adds JPEG portraits for the fictional Anna and Boris accounts. The images are embedded as base64 so seeding works offline and through the existing avatar API. Existing avatars are preserved.

Portraits are cropped to 256 × 256 pixels and compressed as JPEG:

- Anna: [Woman in Collared Shirt — Andrea Piacquadio, Pexels](https://www.pexels.com/photo/woman-in-collared-shirt-774909/).
- Boris: [Man Wearing Black T-shirt — Stefan Stefancik, Pexels](https://www.pexels.com/photo/man-wearing-black-t-shirt-220453/).

[Pexels license](https://www.pexels.com/license/). The people pictured are stock models, not actual Citeria specialists.

`V20261109190000__add_remaining_demo_specialists.sql` persists six additional fictional specialists (David, Elena, Laura, Marcus, Sofia and Tomas), their 16 existing demo offerings, and portraits. It preserves existing users, offerings and avatars. Together, both avatar seeds cover all eight demo specialists.

Additional Pexels portraits, cropped to 256 × 256 JPEG:

- David: [Pexels photo 614810](https://www.pexels.com/photo/614810/).
- Elena: [Pexels photo 415829](https://www.pexels.com/photo/415829/).
- Laura: [Pexels photo 1239291](https://www.pexels.com/photo/1239291/).
- Marcus: [Pexels photo 2379004](https://www.pexels.com/photo/2379004/).
- Sofia: [Pexels photo 733872](https://www.pexels.com/photo/733872/).
- Tomas: [Pexels photo 91227](https://www.pexels.com/photo/91227/).

`V20261110130000__add_demo_about_and_hours.sql` adds About texts for all eight demo specialists and working hours for the six that had none, so every demo profile has bookable slots. Texts and hours edited by hand are preserved.

`V20261227130000__add_more_showcase_accounts.sql` adds twelve more specialists with offerings, working hours and portraits, and six clients. It marks all fictional accounts as `SHOWCASE`, which turns on automatic replies and protects them from the cleanup.

Portraits, cropped to 256 × 256 JPEG:

- Helena: [Pexels photo 1181686](https://www.pexels.com/photo/1181686/).
- Nina: [Pexels photo 1181690](https://www.pexels.com/photo/1181690/).
- Leo: [Pexels photo 1222271](https://www.pexels.com/photo/1222271/).
- Maya: [Pexels photo 1239288](https://www.pexels.com/photo/1239288/).
- Erik: [Pexels photo 1300402](https://www.pexels.com/photo/1300402/).
- Adrian: [Pexels photo 1516680](https://www.pexels.com/photo/1516680/).
- Martin: [Pexels photo 2182970](https://www.pexels.com/photo/2182970/).
- Daniel: [Pexels photo 3778603](https://www.pexels.com/photo/3778603/).
- Oscar: [Pexels photo 3785079](https://www.pexels.com/photo/3785079/).
- Emma: [Pexels photo 1024311](https://www.pexels.com/photo/1024311/).
- Olivia: [Pexels photo 1065084](https://www.pexels.com/photo/1065084/).
- Chloe: [Pexels photo 1130626](https://www.pexels.com/photo/1130626/).
