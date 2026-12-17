# Grove HR demo

[Launch Grove HR](https://aceguy17.github.io/grove-hr/) or open index.html in a recent browser. The entire demo runs offline. The sample organisation and HR transactions are fictional. All users of the browser profile share the same local demo, without authentication. Do not enter real employee data.

## Five-minute tour

1. In Recruitment, hire Harper Lee. Confirm the offer details and follow the new record into Onboarding. Tick off a task and find Harper in People.
2. From Approvals, approve a leave request. Open Calendar and select the date. In Roster, try assigning that employee a shift during leave.
3. Approve a timesheet. Open Payroll and simulate a pay run. Check that those hours leave the outstanding list and appear in the run history.
4. In Performance, edit a goal, propose a pay change or nominate a successor. A demo administrator can approve their own proposals.
5. Mark a course complete in Learning. Check the updated figures in Insights and export the directory as CSV.
6. Use Demo settings to reset. Reset removes your edits from the current browser storage.

## Simulation limits

The roster assumes one same-day shift per employee per date. Timesheets are submitted separately. Gross estimates use the current hourly rate, without award interpretation, tax, super, overtime, breaks or paid leave. The mini trend lines on the dashboard are decorative samples. No external services, emails, AI, signatures or payments are connected. Browser settings and the file location can affect local storage.

## Source

Run `node build.cjs` inside this directory to regenerate index.html using the bundled assets. The optional check.cjs browser test requires the playwright Node package and Google Chrome. Run it from this directory with `node check.cjs`.

Portrait samples from [Random User](https://randomuser.me/photos). Lucide icon and Inter font licences are included.
