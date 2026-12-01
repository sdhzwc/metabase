import { useEffect, useMemo, useState } from "react";
import { t } from "ttag";

import { useIsSmallScreen } from "metabase/common/hooks/use-is-small-screen";
import {
  getDefaultVisibleParameterSlugs,
  getVisibleParameterSlugs,
  saveVisibleParameterSlugs,
} from "metabase/querying/components/parameter-display-config";
import {
  Box,
  Button,
  Checkbox,
  Flex,
  Icon,
  Popover,
  Text,
  TextInput,
} from "metabase/ui";

import VisibilityTogglerS from "../VisibilityToggler/VisibilityToggler.module.css";
import { useNativeQueryEditorContext } from "../context/NativeQueryEditorContext";

import S from "./ParameterDisplayConfigButton.module.css";

export function ParameterDisplayConfigButton({
  excludedParameterIds,
}: { excludedParameterIds?: ReadonlySet<string> } = {}) {
  const { question, setParameterValue, isNativeEditorOpen } =
    useNativeQueryEditorContext();
  const isSmallScreen = useIsSmallScreen();
  const parameters = question
    .parameters()
    .filter(({ id }) => !excludedParameterIds?.has(id));
  const cardId = question.id() ?? question.card().original_card_id;
  const parameterSlugKey = parameters.map(({ slug }) => slug).join("\u0000");
  const parameterSlugs = useMemo(
    () => (parameterSlugKey ? parameterSlugKey.split("\u0000") : []),
    [parameterSlugKey],
  );

  const [opened, setOpened] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    getDefaultVisibleParameterSlugs(parameterSlugs),
  );
  const [draftSlugs, setDraftSlugs] = useState<string[]>([]);
  const title = t`Configure visible parameters`;
  const searchLabel = t`Search parameters`;

  useEffect(() => {
    setSelectedSlugs(getVisibleParameterSlugs(cardId, parameterSlugs));
  }, [cardId, parameterSlugs]);

  const filteredParameters = parameters.filter((parameter) => {
    const query = search.trim().toLocaleLowerCase();
    return (
      !query ||
      `${parameter.name} ${parameter.slug}`.toLocaleLowerCase().includes(query)
    );
  });

  if (
    isSmallScreen ||
    isNativeEditorOpen ||
    !setParameterValue ||
    parameters.length === 0
  ) {
    return null;
  }

  const openConfig = () => {
    setSearch("");
    setDraftSlugs(selectedSlugs);
    setOpened(true);
  };

  const toggleSlug = (slug: string) => {
    setDraftSlugs((current) =>
      current.includes(slug)
        ? current.filter((currentSlug) => currentSlug !== slug)
        : [...current, slug],
    );
  };

  const save = () => {
    setSelectedSlugs(draftSlugs);
    saveVisibleParameterSlugs(cardId, draftSlugs);
    setOpened(false);
  };

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      position="bottom-end"
      offset={10}
      withArrow
    >
      <Popover.Target>
        <Flex
          component="button"
          type="button"
          align="center"
          className={`${VisibilityTogglerS.ToggleContent} ${S.trigger}`}
          onClick={openConfig}
        >
          <Text component="span" mr="sm" miw={70}>
            {title}
          </Text>
          <Icon name="gear" size={18} aria-hidden />
        </Flex>
      </Popover.Target>
      <Popover.Dropdown className={S.dropdown} p={0}>
        <Box className={S.content}>
          <Box className={S.header}>
            <Text fw="bold" size="md" c="text-primary">
              {title}
            </Text>
            <Flex align="center" gap="xs" mt="xs">
              <Icon name="info" size={14} c="text-secondary" />
              <Text size="sm" c="text-secondary">
                {t`${parameters.length} parameters, ${draftSlugs.length} selected`}
              </Text>
            </Flex>
            <TextInput
              value={search}
              placeholder={searchLabel}
              aria-label={searchLabel}
              leftSection={<Icon name="search" size={16} />}
              onChange={(event) => setSearch(event.target.value)}
              mt="md"
            />
            <Flex gap="sm" mt="xs">
              <Button
                className={S.bulkButton}
                variant="outline"
                size="xs"
                onClick={() => setDraftSlugs(parameterSlugs)}
              >
                {t`Select all`}
              </Button>
              <Button
                className={S.bulkButton}
                variant="outline"
                size="xs"
                onClick={() =>
                  setDraftSlugs(getDefaultVisibleParameterSlugs(parameterSlugs))
                }
              >
                {t`Reset`}
              </Button>
            </Flex>
          </Box>
          <Box className={S.options}>
            {filteredParameters.map((parameter) => (
              <Checkbox
                key={parameter.slug}
                className={S.option}
                label={parameter.name || parameter.slug}
                checked={draftSlugs.includes(parameter.slug)}
                onChange={() => toggleSlug(parameter.slug)}
              />
            ))}
          </Box>
          <Box className={S.footer}>
            <Flex gap="sm">
              <Button fullWidth onClick={save}>
                {t`Save`}
              </Button>
              <Button fullWidth onClick={() => setOpened(false)}>
                {t`Cancel`}
              </Button>
            </Flex>
          </Box>
        </Box>
      </Popover.Dropdown>
    </Popover>
  );
}
