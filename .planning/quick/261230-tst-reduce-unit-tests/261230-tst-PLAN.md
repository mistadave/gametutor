# Quick task 261230-tst: reduce the unit tests

Requested by the user: 1026 unit tests are far too many for this app; about 80% coverage is enough.

1. Remove tests of pure looks, repeated markup-as-text checks, permutations of states and late answers,
   and checks that another layer already makes.
2. Keep tests of logic, access rules, failures and main flows. Leave the database, function and stack tests as they are.
3. Remove unused helpers and compare the coverage before and after.
