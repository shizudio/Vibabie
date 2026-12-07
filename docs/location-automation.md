# Automatic city updates

The About page reads `/api/location` and falls back to Beijing when that endpoint is down. Changing the city does not need a redeploy. What the server accepts is `api/location.js`. `npm test` covers it.

## Server setup

On the Vercel project that serves `shizudio.me`, set these for production and preview:

- `BLOB_READ_WRITE_TOKEN` for a private Blob store
- `LOCATION_UPDATE_TOKEN`

The local `.vercel` link may be a different project. Confirm the domain owner first. Never put either value in browser code, repository files, or URLs. Redeploy after changing them.

To revoke a shortcut, rotate `LOCATION_UPDATE_TOKEN`, redeploy, and update the phone before turning automations back on.

## iPhone shortcut

On your iPhone, open the [signed city-and-country shortcut template](https://shizudio.me/shortcuts/wandering-city-country.shortcut).
Its import question asks for your private update key. Paste the
`LOCATION_UPDATE_TOKEN` value supplied privately. Never share the configured
shortcut, since it contains that key. The public template contains only a
placeholder, not a working credential.

The shortcut performs these actions (you can also create them manually):

1. **Get Current Location**.
2. **Get Details of Locations**: select **City** from the current location.
3. Add another **Get Details of Locations**: select **Country** from the same
   current location output, not the City text from the previous action.
4. **If** City **has any value**. Put the following request inside this block,
   so an unavailable city never clears the last saved one.
5. **Get Contents of URL**: `https://shizudio.me/api/location`.
   Set method to **POST**, add header **Authorization** with value
   `Bearer YOUR_PRIVATE_UPDATE_TOKEN`, and select **JSON** request body.
   Add text field **city** using the **City** output from step 2, and text
   field **country** using the **Country** output from step 3.
6. End the **If** block.

If you already installed the city-only shortcut, edit it to add the Country
action and JSON field above. Reinstallation is unnecessary, and the existing
automations can keep referencing that shortcut.

Run it manually once on the iPhone. Allow location access and requests to
`shizudio.me` when prompted. Confirm the published city before enabling its
automatic runs. The phone resolves coordinates into a city locally through
Apple's location services; only City and Country text are posted to the website.

Create three **Time of Day** personal automations, daily at **09:00, 15:00,
and 21:00**, each running **Update wandering city** with **Run Immediately**
(or disable **Ask Before Running**, depending on iOS version). Enable
running while locked if that option is shown. These are phone automations,
not a scheduled task running on the website.

This provides automatic periodic updates, not continuous detection of a
city boundary. iOS can delay or fail a run when the phone is offline or
cannot obtain a city; the site keeps its last saved city. Add an **Airplane
Mode → Turned Off** automation for the same shortcut if you want an extra
update after flights. Initial permissions and enabling personal automations
must be completed on the iPhone.

To stop updates, disable the personal automations.

Apple references: [personal automations](https://support.apple.com/guide/shortcuts/add-automations-apdfbdbd7123/ios)
and [API requests in Shortcuts](https://support.apple.com/guide/shortcuts/request-your-first-api-apd58d46713f/ios).
