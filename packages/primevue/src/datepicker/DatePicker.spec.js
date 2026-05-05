import { mount } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import { nextTick, reactive } from 'vue';
import DatePicker from './DatePicker.vue';

const createFormContext = (initialValues = {}) => {
    const fieldStates = reactive({});

    const getFieldState = (name) => {
        if (!fieldStates[name]) {
            fieldStates[name] = reactive({ value: initialValues[name] });
        }

        return fieldStates[name];
    };

    return {
        initialValues,
        register(name) {
            getFieldState(name);

            return {
                name,
                onBlur: vi.fn(),
                onChange: ({ value }) => {
                    getFieldState(name).value = value;
                }
            };
        },
        getFieldState,
        setFieldValue(name, value) {
            getFieldState(name).value = value;
        }
    };
};

const mountWithFormContext = (initialValue) => {
    const formContext = createFormContext({ date: initialValue });

    return {
        formContext,
        wrapper: mount(DatePicker, {
            global: {
                plugins: [PrimeVue],
                provide: {
                    $pcForm: formContext
                },
                stubs: {
                    teleport: true
                }
            },
            props: {
                name: 'date',
                showTime: true
            }
        })
    };
};

describe('DatePicker.vue', () => {
    let wrapper;

    beforeEach(() => {
        wrapper = mount(DatePicker, {
            global: {
                plugins: [PrimeVue],
                stubs: {
                    teleport: true
                }
            },
            props: {
                modelValue: ''
            }
        });
    });

    it('should exist', async () => {
        expect(wrapper.find('.p-datepicker.p-component').exists()).toBe(true);
        expect(wrapper.find('.p-datepicker-input').exists()).toBe(true);

        let input = wrapper.find('.p-datepicker-input');

        await input.trigger('focus');

        expect(wrapper.find('.p-datepicker.p-component').exists()).toBe(true);
        expect(wrapper.find('.p-datepicker-today').exists()).toBe(true);
        expect(wrapper.find('.p-datepicker-prev-button').exists()).toBe(true);
        expect(wrapper.find('.p-datepicker-prev-next').exists()).toBe(false);
        expect(wrapper.find('.p-datepicker-today').text()).toEqual(new Date().getDate().toString());
    });

    it('should select a date', async () => {
        await wrapper.setProps({ inline: true });

        const event = { day: 8, month: 2, year: 2022, today: false, selectable: true };

        const onDateSelect = vi.spyOn(wrapper.vm, 'onDateSelect');

        await wrapper.vm.onDateSelect({ currentTarget: { focus: () => {} } }, event);
        expect(onDateSelect).toHaveBeenCalled();
    });

    it('should calculate the correct view date when in range mode', async () => {
        const dateOne = new Date();
        const dateTwo = new Date();

        dateTwo.setFullYear(dateOne.getFullYear(), dateOne.getMonth() + 2, dateOne.getDate());
        await wrapper.setProps({ selectionMode: 'range', showTime: true, modelValue: [dateOne, dateTwo] });

        const expectedViewDate = new Date(dateTwo.getFullYear(), dateTwo.getMonth(), 1);

        expect(wrapper.vm.viewDate.getFullYear()).toEqual(expectedViewDate.getFullYear());
        expect(wrapper.vm.viewDate.getMonth()).toEqual(expectedViewDate.getMonth());
    });

    it('should open a year view when there is selected date (fix: #6203)', async () => {
        const dateOne = new Date();

        dateOne.setFullYear(1988, 9, 10);

        await wrapper.setProps({ modelValue: dateOne });

        const input = wrapper.find('.p-datepicker-input');

        await input.trigger('focus');

        const yearSelectButton = wrapper.find('.p-datepicker .p-datepicker-select-year');

        expect(yearSelectButton.exists()).toBe(true);
        expect(yearSelectButton.text()).toBe('1988');

        await yearSelectButton.trigger('click');

        expect(wrapper.find('.p-datepicker-decade').exists()).toBe(true);
        expect(wrapper.find('.p-datepicker-decade').text()).toBe('1980 - 1989');
    });

    it('should not show other months when showOtherMonths is false', async () => {
        const dateOne = new Date();

        dateOne.setFullYear(1988, 5, 15);

        await wrapper.setProps({ modelValue: dateOne, showOtherMonths: false });

        const input = wrapper.find('.p-datepicker-input');

        await input.trigger('focus');

        expect(wrapper.find('.p-datepicker-other-month span').exists()).toBe(false);

        await input.trigger('blur');

        await wrapper.setProps({ showOtherMonths: true });

        await input.trigger('focus');

        expect(wrapper.find('.p-datepicker-other-month span').exists()).toBe(true);
    });

    it('should correctly set the year when view="year" and value is set via the input', async () => {
        const dateOne = new Date();
        const dateTwo = new Date();

        dateTwo.setFullYear(1988, 5, 15);

        await wrapper.setProps({ view: 'year', dateFormat: 'yy', modelValue: dateOne });

        const input = wrapper.find('.p-datepicker-input');

        await input.trigger('focus');

        expect(wrapper.find('.p-datepicker-decade').exists()).toBe(true);
        expect(wrapper.find('.p-datepicker-decade').text()).toBe('2020 - 2029');

        await wrapper.setProps({ modelValue: dateTwo });

        expect(wrapper.find('.p-datepicker-decade').text()).toBe('1980 - 1989');
    });

    it('should sync state from form initial values (fix: #7806)', async () => {
        const initialDate = new Date(1988, 9, 10, 14, 30);
        const { wrapper } = mountWithFormContext(initialDate);
        const input = wrapper.find('.p-datepicker-input');

        expect(input.element.value).toContain('1988');
        expect(wrapper.vm.currentYear).toBe(1988);

        await input.trigger('focus');

        expect(wrapper.find('.p-datepicker .p-datepicker-select-year').text()).toBe('1988');
    });

    it('should sync state when form values change programmatically (fix: #7806)', async () => {
        const { wrapper, formContext } = mountWithFormContext(new Date(1988, 9, 10, 14, 30));
        const input = wrapper.find('.p-datepicker-input');

        formContext.setFieldValue('date', new Date(1991, 2, 5, 8, 15));
        await nextTick();

        expect(input.element.value).toContain('1991');
        expect(wrapper.vm.currentYear).toBe(1991);

        await input.trigger('focus');

        expect(wrapper.find('.p-datepicker .p-datepicker-select-year').text()).toBe('1991');
    });
});
