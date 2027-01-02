@shop @checkout
Feature: Checkout

  Background:
    Given a signed-in shopper at checkout

  Scenario: A complete order gets an order number
    When the shopper fills in shipping, accepts the terms and pays
    Then the confirmation shows an order number

  Scenario: Pay stays disabled until the terms are accepted
    When the shopper fills in shipping without accepting the terms
    Then the Pay button is disabled
