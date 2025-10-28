# Description

This is the project for MAD assignment.

We'll get good marks on this subject!

# Initial setup

Run

```
git clone https://github.com/robinsao/mad-proj.git
npm install
```

# A few things to note

- Every time before starting your work and before running `git push origin`, please run
  ```
  git pull

  # If the above command gives an output other than "Already up to date.", then run this command as well
  npm install
  ```
- Make sure dependencies that you want to install are compatible with both react-native and expo go. You can check if that's the case by looking up the dependency [here](https://reactnative.directory/?expoGo=true) (make sure the filter "Works with Expo Go" is checked).
- Install dependencies with `npx expo install <dependency>` insead of `npm install <dependency>`. The former command ensures expo installs latest expo-compatible version of the dependency, while the latter command doesn't do compatibility checks.