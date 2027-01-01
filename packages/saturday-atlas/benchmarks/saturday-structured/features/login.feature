@shop @login
Feature: Sign in

  Scenario: A known shopper signs in
    When the shopper signs in with valid credentials
    Then the shopper is signed in

  Scenario: A wrong password is refused
    When the shopper signs in with the password "wrong-password"
    Then the sign-in error mentions "invalid"

  Scenario: Both fields are required
    When the shopper submits the sign-in form empty
    Then the username field is marked invalid
