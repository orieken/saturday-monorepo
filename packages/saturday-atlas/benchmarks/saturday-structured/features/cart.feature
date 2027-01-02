@shop @cart
Feature: Cart

  Background:
    Given a signed-in shopper with one product in the cart

  Scenario: The added product is in the cart once
    Then the cart holds the added product with quantity "1"

  Scenario: Changing the quantity changes the total
    When the shopper sets the quantity to 3
    Then the total is 3 times the single-item total

  Scenario: A quantity of 0 removes the line
    When the shopper sets the quantity to 0
    Then the cart is empty
