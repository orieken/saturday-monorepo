@shop @search
Feature: Product search

  Background:
    Given a signed-in shopper

  Scenario: Search narrows the products by name
    When the shopper searches for "shirt"
    Then every product shown mentions "shirt"

  Scenario: A search with no match shows nothing
    When the shopper searches for "zzz-no-such-product-zzz"
    Then no products are shown
