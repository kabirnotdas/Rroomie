# Test plan

Automatic: run `npm test`. Expect 19 passes and 0 fails.

On the web page (phone and computer), then on a real Android phone:
- [ ] Welcome Screen: nothing sits under the status bar or navigation bar
- [ ] Log In says it isn't ready yet
- [ ] Get Started opens question 1 of 34; Continue without answering asks for one
- [ ] The phone's back button goes to the previous question and keeps the answers
- [ ] Highest rent only offers amounts from the lowest rent up
- [ ] Two people with no area in common get no match
- [ ] Refreshing the web page keeps the answers and the place
- [ ] Two similar people get a high score; opposites get a low one
- [ ] "No smoking at all" set as a must, with a friend who smokes, gives no match
- [ ] With the phone's font size at its largest, every page can still be used
