import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { DirectionProvider } from "@/components/direction/direction";
import { Tabs, TabsList, TabsTrigger } from "@/components/tabs/tabs";

it("reaches the Radix packages, which must share one react-direction version", async () => {
  render(
    <DirectionProvider>
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTrigger value="one">یک</TabsTrigger>
          <TabsTrigger value="two">دو</TabsTrigger>
        </TabsList>
      </Tabs>
    </DirectionProvider>,
  );
  await userEvent.click(screen.getByRole("tab", { name: "یک" }));
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(screen.getByRole("tab", { name: "دو" }));
});
