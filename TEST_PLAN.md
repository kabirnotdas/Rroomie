# Test plan

With two people on two phones, once the real app is on:
- [ ] Both join, see each other in Discover, like each other and get a match
- [ ] Messages arrive both ways within a few seconds
- [ ] Before the second like, the first person's like isn't visible anywhere
- [ ] Block removes the chat for both; Unmatch does too
- [ ] Pausing hides a profile; deleting it removes the chat from the other person
- [ ] A birthday under 18 is refused
- [ ] Dark mode follows the phone, and My profile > Appearance can change it
- [ ] Invite people opens the phone's share menu
- [ ] Signing up without 2 photos is refused; photos from the phone's gallery and camera both upload
- [ ] The selfie check opens the front camera, and an approved selfie shows "Photos checked"
- [ ] Show distance asks for permission, and a second phone sees "About … km away"
- [ ] "Tell us more about yourself" can be skipped
- [ ] After a like, the app says you're waiting for the other person, and Chats lists them
- [ ] Someone who picked another area appears after everyone from yours, marked "Different area"
- [ ] A report appears under Profile > Reports for the team, and Suspend hides that person

Database: `tests/backend/` runs against a local copy only, never the real project.

Automatic: run `npm test`. Expect 20 passes and 0 fails.

On the web page (phone and computer), then on a real Android phone:
- [ ] Welcome Screen: nothing sits under the status bar or navigation bar
- [ ] Log In says it isn't ready yet
- [ ] Build my home opens the front door; Next without answering asks for a choice
- [ ] Every slider can be dragged with a finger, and the room changes as it moves
- [ ] The phone's back button goes to the previous question and keeps the answers
- [ ] Highest rent only offers amounts from the lowest rent up
- [ ] Two people with no area in common get no match
- [ ] Refreshing the web page keeps the answers and the place
- [ ] Two similar people get a high score; opposites get a low one
- [ ] "No smoking at all" set as a must, with a friend who smokes, gives no match
- [ ] With the phone's font size at its largest, every page can still be used
