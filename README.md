NestJS/sqllite
Function
-set/get staff
-hierarchy(Managers/Sales/employer) 
-salary(Managers-5% with limit 40% /Sales-1% with limit 35%/employer -3% with limit 30%)
-checking dismissal and setting salary to 0.
-checking random entries of identical people 
(checking to make sure that not all identical people are added in the first 5 minutes).
-complete tests done
-to change any parameters just change them in the ".evn" file
# development
$ npm run start
# watch mode
$ npm run start:dev
# running tests
$ npm run test
